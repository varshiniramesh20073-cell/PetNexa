import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { products } from '../data'

export default function Store() {
  const [cart, setCart] = useState<number[]>([])
  const total = cart.reduce((s, id) => s + (products.find((p) => p.id === id)?.price ?? 0), 0)

  return (
    <div>
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold">Pet Store</h2>
        <div className="flex items-center gap-2 text-sm bg-white border border-brand-100 rounded-full px-3 py-1">
          <ShoppingCart size={16} /> {cart.length} items · ₹{total}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
        {products.map((p) => (
          <div key={p.id} className="bg-white rounded-xl border border-brand-100 p-4">
            <div className="h-24 rounded-lg bg-brand-100 flex items-center justify-center text-3xl">🐾</div>
            <div className="text-xs text-slate-400 mt-3">{p.category}</div>
            <div className="font-semibold text-sm">{p.name}</div>
            <div className="text-brand-700 font-bold mt-1">₹{p.price}</div>
            <button disabled={!p.stock} onClick={() => setCart([...cart, p.id])}
              className="mt-2 w-full text-sm rounded px-3 py-1.5 bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-400">
              {p.stock ? 'Add to cart' : 'Out of stock'}
            </button>
          </div>
        ))}
      </div>
      {cart.length > 0 && <button onClick={() => setCart([])} className="mt-4 text-sm text-slate-500 underline">Clear cart</button>}
    </div>
  )
}
