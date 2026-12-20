import { supabase } from './supabase'
import type {
  EmergencyInfo,
  LitterAlert,
  Pet,
  PetType,
  Post,
  PostComment,
  PublicPet,
  User,
  Vaccine,
} from '../types'

// ---------------------------------------------------------------------------
// Row shapes returned by PostgREST (snake_case), mapped to the app's types.
// ---------------------------------------------------------------------------

interface ProfileRow {
  id: string
  name: string | null
  email: string | null
  phone: string | null
  city: string | null
  avatar: string | null
  saved_alerts: string[] | null
  created_at: string
}

interface PetRow {
  id: string
  owner_id: string
  public_id: string
  name: string
  type: string
  breed: string | null
  gender: string | null
  birth_date: string | null
  emergency: unknown
  is_lost: boolean | null
  created_at: string
}

interface VaccineRow {
  id: string
  pet_id: string
  name: string
  due_date: string
  given_date: string | null
}

interface CommentRow {
  id: string
  author: string | null
  text: string
  created_at: string
}

interface PostRow {
  id: string
  author_id: string | null
  author: string | null
  text: string
  tag: string | null
  liked_by: string[] | null
  created_at: string
  post_comments?: CommentRow[] | null
}

interface AlertRow {
  id: string
  author: string | null
  pet_type: string
  breed: string | null
  count: number | null
  city: string
  created_at: string
}

interface DbError {
  message?: string
  details?: string
  code?: string
}

/** Turns PostgREST / network errors into short, friendly messages. */
function fail(error: DbError | null | undefined, fallback: string): never {
  const message = `${error?.message ?? ''} ${error?.details ?? ''}`.trim()
  if (/failed to fetch|networkerror|network request failed|load failed/i.test(message)) {
    throw new Error('Cannot reach the database. Check your internet connection and try again.')
  }
  if (/row-level security|permission denied|not authorized/i.test(message)) {
    throw new Error('You do not have permission to do that.')
  }
  if (/duplicate key|already exists/i.test(message)) {
    throw new Error('That record already exists.')
  }
  if (/invalid input syntax for type uuid/i.test(message)) {
    throw new Error('That record could not be found.')
  }
  if (/could not find the table|relation .* does not exist|schema cache/i.test(message)) {
    throw new Error('The database tables are not set up yet. Run supabase/schema.sql in your Supabase SQL Editor, then try again.')
  }
  throw new Error(message || fallback)
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

export function normalizeEmergency(value: unknown): EmergencyInfo {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
  return {
    altPhone: text(raw.altPhone),
    address: text(raw.address),
    vetName: text(raw.vetName),
    vetPhone: text(raw.vetPhone),
    bloodGroup: text(raw.bloodGroup),
    medical: text(raw.medical),
  }
}

const PET_TYPES: PetType[] = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Other']
const asPetType = (value: unknown): PetType =>
  PET_TYPES.includes(value as PetType) ? (value as PetType) : 'Other'

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

const mapProfile = (row: ProfileRow): User => ({
  id: row.id,
  name: row.name ?? '',
  email: row.email ?? '',
  phone: row.phone ?? '',
  city: row.city ?? '',
  avatar: row.avatar ?? undefined,
  savedAlerts: row.saved_alerts ?? [],
  createdAt: row.created_at ?? new Date().toISOString(),
})

export async function fetchProfile(userId: string, fallback: { email?: string; name?: string } = {}): Promise<User> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) fail(error, 'Could not load your profile.')
  if (data) return mapProfile(data as ProfileRow)

  // The signup trigger normally creates this row. If the schema was installed
  // without the trigger, create our own profile row instead of failing.
  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: userId,
        name: fallback.name ?? '',
        email: fallback.email ?? '',
        phone: '',
        city: '',
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single()
  if (insertError) fail(insertError, 'Could not create your profile. Run supabase/schema.sql in Supabase first.')
  return mapProfile(created as ProfileRow)
}

export type ProfilePatch = Partial<Pick<User, 'name' | 'phone' | 'city' | 'avatar' | 'savedAlerts'>>

export async function saveProfile(userId: string, patch: ProfilePatch): Promise<User> {
  const row: Record<string, unknown> = {}
  if (patch.name !== undefined) row.name = patch.name
  if (patch.phone !== undefined) row.phone = patch.phone
  if (patch.city !== undefined) row.city = patch.city
  if (patch.avatar !== undefined) row.avatar = patch.avatar ? patch.avatar : null
  if (patch.savedAlerts !== undefined) row.saved_alerts = patch.savedAlerts

  const { data, error } = await supabase
    .from('profiles')
    .update(row)
    .eq('id', userId)
    .select('*')
    .single()
  if (error) fail(error, 'Could not save your profile.')
  return mapProfile(data as ProfileRow)
}

// ---------------------------------------------------------------------------
// Pets
// ---------------------------------------------------------------------------

const mapPet = (row: PetRow): Pet => ({
  id: row.id,
  name: row.name,
  type: asPetType(row.type),
  breed: row.breed ?? '',
  gender: row.gender === 'Female' ? 'Female' : 'Male',
  birthDate: row.birth_date ?? '',
  emergency: normalizeEmergency(row.emergency),
  publicId: row.public_id ?? undefined,
  isLost: row.is_lost ?? false,
})

export type PetInput = Omit<Pet, 'id'>
export type PetPatch = Partial<Omit<Pet, 'id'>>

export async function listPets(userId: string): Promise<Pet[]> {
  const { data, error } = await supabase
    .from('pets')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: true })
  if (error) fail(error, 'Could not load your pets.')
  return ((data ?? []) as PetRow[]).map(mapPet)
}

export async function createPet(ownerId: string, pet: PetInput): Promise<Pet> {
  const { data, error } = await supabase
    .from('pets')
    .insert({
      owner_id: ownerId,
      name: pet.name,
      type: pet.type,
      breed: pet.breed ?? '',
      gender: pet.gender ?? 'Male',
      birth_date: pet.birthDate ?? '',
      emergency: pet.emergency ?? normalizeEmergency(null),
      is_lost: pet.isLost ?? false,
    })
    .select('*')
    .single()
  if (error) fail(error, 'Could not add your pet.')
  return mapPet(data as PetRow)
}

export async function updatePet(id: string, patch: PetPatch): Promise<Pet> {
  const row: Record<string, unknown> = {}
  if (patch.name !== undefined) row.name = patch.name
  if (patch.type !== undefined) row.type = patch.type
  if (patch.breed !== undefined) row.breed = patch.breed
  if (patch.gender !== undefined) row.gender = patch.gender
  if (patch.birthDate !== undefined) row.birth_date = patch.birthDate
  if (patch.emergency !== undefined) row.emergency = normalizeEmergency(patch.emergency)
  if (patch.isLost !== undefined) row.is_lost = patch.isLost

  const { data, error } = await supabase.from('pets').update(row).eq('id', id).select('*').single()
  if (error) fail(error, 'Could not save your pet.')
  return mapPet(data as PetRow)
}

export async function deletePet(id: string): Promise<void> {
  const { error } = await supabase.from('pets').delete().eq('id', id)
  if (error) fail(error, 'Could not delete your pet.')
}

// ---------------------------------------------------------------------------
// Vaccines
// ---------------------------------------------------------------------------

const mapVaccine = (row: VaccineRow): Vaccine => ({
  id: row.id,
  petId: row.pet_id,
  name: row.name,
  dueDate: row.due_date,
  givenDate: row.given_date ?? undefined,
})

export async function listVaccines(userId: string): Promise<Vaccine[]> {
  const { data, error } = await supabase
    .from('vaccines')
    .select('*')
    .eq('owner_id', userId)
    .order('due_date', { ascending: true })
  if (error) fail(error, 'Could not load vaccinations.')
  return ((data ?? []) as VaccineRow[]).map(mapVaccine)
}

export async function createVaccine(ownerId: string, vaccine: Omit<Vaccine, 'id'>): Promise<Vaccine> {
  const { data, error } = await supabase
    .from('vaccines')
    .insert({
      owner_id: ownerId,
      pet_id: vaccine.petId,
      name: vaccine.name,
      due_date: vaccine.dueDate,
      given_date: vaccine.givenDate ?? null,
    })
    .select('*')
    .single()
  if (error) fail(error, 'Could not add the vaccine.')
  return mapVaccine(data as VaccineRow)
}

export async function updateVaccine(id: string, patch: Partial<Omit<Vaccine, 'id'>>): Promise<Vaccine> {
  const row: Record<string, unknown> = {}
  if (patch.name !== undefined) row.name = patch.name
  if (patch.dueDate !== undefined) row.due_date = patch.dueDate
  if (patch.givenDate !== undefined) row.given_date = patch.givenDate || null

  const { data, error } = await supabase.from('vaccines').update(row).eq('id', id).select('*').single()
  if (error) fail(error, 'Could not update the vaccine.')
  return mapVaccine(data as VaccineRow)
}

export async function deleteVaccine(id: string): Promise<void> {
  const { error } = await supabase.from('vaccines').delete().eq('id', id)
  if (error) fail(error, 'Could not delete the vaccine.')
}

// ---------------------------------------------------------------------------
// Community feed
// ---------------------------------------------------------------------------

const POST_SELECT = 'id, author_id, author, text, tag, liked_by, created_at, post_comments(id, author, text, created_at)'

const mapPost = (row: PostRow): Post => ({
  id: row.id,
  author: row.author ?? '',
  authorId: row.author_id ?? undefined,
  text: row.text,
  tag: row.tag ?? 'Question',
  time: row.created_at,
  likedBy: row.liked_by ?? [],
  comments: [...(row.post_comments ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map<PostComment>((c) => ({ id: c.id, author: c.author ?? '', text: c.text })),
})

export async function listPosts(): Promise<Post[]> {
  const { data, error } = await supabase
    .from('posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .order('created_at', { referencedTable: 'post_comments', ascending: true })
    .limit(100)
  if (error) fail(error, 'Could not load the community feed.')
  return ((data ?? []) as PostRow[]).map(mapPost)
}

export async function createPost(user: User, body: string, tag: string): Promise<Post> {
  const { data, error } = await supabase
    .from('posts')
    .insert({ author_id: user.id, author: user.name, text: body, tag })
    .select(POST_SELECT)
    .single()
  if (error) fail(error, 'Could not publish your post.')
  return mapPost(data as PostRow)
}

/** Returns the updated list of user ids that liked the post. */
export async function togglePostLike(postId: string): Promise<string[]> {
  const { data, error } = await supabase.rpc('toggle_post_like', { p_post_id: postId })
  if (error) fail(error, 'Could not update the like.')
  const row = (Array.isArray(data) ? data[0] : data) as { liked_by?: string[] } | null
  return row?.liked_by ?? []
}

export async function addPostComment(post: Post, user: User, body: string): Promise<PostComment> {
  const { data, error } = await supabase
    .from('post_comments')
    .insert({ post_id: post.id, author_id: user.id, author: user.name, text: body })
    .select('id, author, text')
    .single()
  if (error) fail(error, 'Could not add your comment.')
  const row = data as { id: string; author: string | null; text: string }
  return { id: row.id, author: row.author ?? '', text: row.text }
}

// ---------------------------------------------------------------------------
// Newborn litter alerts
// ---------------------------------------------------------------------------

const mapAlert = (row: AlertRow): LitterAlert => ({
  id: row.id,
  petType: asPetType(row.pet_type),
  breed: row.breed ?? '',
  count: row.count ?? 1,
  city: row.city,
  date: row.created_at,
  author: row.author ?? '',
})

export async function listAlerts(): Promise<LitterAlert[]> {
  const { data, error } = await supabase
    .from('litter_alerts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) fail(error, 'Could not load litter alerts.')
  return ((data ?? []) as AlertRow[]).map(mapAlert)
}

export interface NewAlert {
  petType: PetType
  breed: string
  count: number
  city: string
}

export async function createAlert(user: User, input: NewAlert): Promise<LitterAlert> {
  const { data, error } = await supabase
    .from('litter_alerts')
    .insert({
      author_id: user.id,
      author: user.name,
      pet_type: input.petType,
      breed: input.breed.trim() || 'Mixed',
      count: Math.min(20, Math.max(1, Number(input.count) || 1)),
      city: input.city.trim(),
    })
    .select('*')
    .single()
  if (error) fail(error, 'Could not post the alert.')
  return mapAlert(data as AlertRow)
}

// ---------------------------------------------------------------------------
// Public collar-QR page (no login; goes through a limited database function)
// ---------------------------------------------------------------------------

interface PublicPetPayload {
  name?: string
  type?: string
  breed?: string
  isLost?: boolean
  emergency?: unknown
  ownerName?: string
  ownerPhone?: string
  updatedAt?: number | string
}

export async function loadPublicPet(publicId: string): Promise<PublicPet | null> {
  const { data, error } = await supabase.rpc('get_public_pet', { p_public_id: publicId })
  if (error) {
    if (/could not find the function|schema cache/i.test(error.message ?? '')) {
      throw new Error('The public pet lookup is not set up yet. Run supabase/schema.sql in Supabase.')
    }
    fail(error, 'Could not load this pet.')
  }
  if (!data) return null
  const row = data as PublicPetPayload
  return {
    name: text(row.name),
    type: asPetType(row.type),
    breed: text(row.breed),
    ownerName: text(row.ownerName),
    ownerPhone: text(row.ownerPhone),
    isLost: Boolean(row.isLost),
    emergency: normalizeEmergency(row.emergency),
    updatedAt: Number(row.updatedAt) || Date.now(),
  }
}
