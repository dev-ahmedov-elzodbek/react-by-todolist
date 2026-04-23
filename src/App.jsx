import { useState, useEffect, useRef } from 'react'
import TimerModal from './components/TimerModal'

const todayStr = new Date().toLocaleDateString('uz-UZ', {
  day: '2-digit', month: 'short', year: 'numeric'
})

const FILTERS = [
  { key: 'all',    label: 'Barchasi' },
  { key: 'active', label: 'Faol' },
  { key: 'done',   label: 'Bajarildi' },
]

function priorityLabel(p) {
  return p === 'high' ? '🔴 Yuqori' : p === 'medium' ? "🟡 O'rta" : '🟢 Past'
}

export default function App() {
  const [todos, setTodos]           = useState(() => {
    try { return JSON.parse(localStorage.getItem('vt_tw2') || '[]') } catch { return [] }
  })
  const [newText, setNewText]       = useState('')
  const [newPriority, setNewPriority] = useState('medium')
  const [newCategory, setNewCategory] = useState('')
  const [filter, setFilter]         = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const [toastMsg, setToastMsg]     = useState('')
  const [editingId, setEditingId]   = useState(null)
  const [editText, setEditText]     = useState('')
  const toastTimer = useRef(null)
  const editInputRef = useRef(null)

  // Persist
  useEffect(() => {
    localStorage.setItem('vt_tw2', JSON.stringify(todos))
  }, [todos])

  // Focus edit input
  useEffect(() => {
    if (editingId && editInputRef.current) editInputRef.current.focus()
  }, [editingId])

  // Derived
  const completedCount = todos.filter(t => t.done).length
  const activeCount    = todos.filter(t => !t.done).length

  const filteredTodos = todos.filter(t => {
    if (filter === 'active' && t.done) return false
    if (filter === 'done'   && !t.done) return false
    const q = searchQuery.trim().toLowerCase()
    if (q && !t.text.toLowerCase().includes(q) && !(t.category || '').toLowerCase().includes(q)) return false
    return true
  })

  function showToast(msg) {
    setToastMsg(msg)
    setToastVisible(true)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastVisible(false), 2500)
  }

  function addTodo() {
    const text = newText.trim()
    if (!text) { showToast("⚠️ Matn bo'sh bo'lmasin!"); return }
    setTodos(prev => [{
      id: Date.now(), text, done: false,
      priority: newPriority, category: newCategory,
      date: todayStr,
    }, ...prev])
    setNewText('')
    showToast("✅ Vazifa qo'shildi!")
  }

  function toggleDone(id) {
    setTodos(prev => prev.map(t => {
      if (t.id !== id) return t
      showToast(!t.done ? '🎉 Bajarildi!' : '↩️ Qayta ochildi')
      return { ...t, done: !t.done }
    }))
  }

  function startEdit(todo) {
    setEditingId(todo.id)
    setEditText(todo.text)
  }

  function saveEdit() {
    const text = editText.trim()
    if (!text) { showToast("⚠️ Matn bo'sh bo'lmasin!"); return }
    setTodos(prev => prev.map(t => t.id === editingId ? { ...t, text } : t))
    setEditingId(null)
    showToast('💾 Saqlandi!')
  }

  function cancelEdit() { setEditingId(null) }

  function deleteTodo(id) {
    setTodos(prev => prev.filter(t => t.id !== id))
    showToast("🗑️ O'chirildi!")
  }

  function clearCompleted() {
    const n = completedCount
    setTodos(prev => prev.filter(t => !t.done))
    showToast(`🧹 ${n} ta tozalandi`)
  }

  function clearAll() {
    if (!confirm("Barcha vazifalarni o'chirmoqchimisiz?")) return
    setTodos([])
    localStorage.removeItem('vt_tw2')
    showToast("🗑️ Hammasi o'chirildi!")
  }

  const emptyIcon = searchQuery ? '🔍' : filter === 'done' ? '⏳' : '✨'
  const emptyText = searchQuery
    ? `"${searchQuery}" bo'yicha hech narsa topilmadi`
    : filter === 'done'
    ? "Hali bajarilgan vazifa yo'q"
    : "Vazifa qo'shing, boshlang!"

  return (
    <div className="bg-s900 text-zinc-100 font-sans min-h-screen flex justify-center items-start py-12 px-4">
      <div className="w-full max-w-2xl">

        {/* HEADER */}
        <header className="text-center mb-10">
          <span className="inline-block bg-brand text-black text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full mb-5">
            Kuningizni biz bilan tartiblang
          </span>
          <h1 className="font-display font-black gradient-text text-5xl sm:text-6xl tracking-tight leading-none mb-3">
            Vazifalarim
          </h1>
          {todos.length > 0
            ? <p className="text-zinc-500 text-sm font-light">Bugun — {todayStr}</p>
            : <p className="text-zinc-500 text-sm font-light">Birinchi vazifangizni qo'shing 🚀</p>
          }
        </header>

        {/* STATISTIKA */}
        <div className="grid grid-cols-3 gap-3 mb-7">
          {[
            { value: todos.length,    label: 'Jami',      color: 'text-brand' },
            { value: completedCount,  label: 'Bajarildi', color: 'text-teal-400' },
            { value: activeCount,     label: 'Qoldi',     color: 'text-violet-400' },
          ].map(({ value, label, color }) => (
            <div key={label} className="bg-s800 border border-s600 rounded-2xl p-4 text-center hover:-translate-y-0.5 transition-transform">
              <div className={`font-display font-bold text-3xl ${color}`}>{value}</div>
              <div className="text-zinc-500 text-xs uppercase tracking-wider mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* QO'SHISH FORMASI */}
        <div className="bg-s800 border border-s600 rounded-2xl p-5 mb-5">
          <div className="flex gap-3 mb-3">
            <input
              type="text"
              value={newText}
              onChange={e => setNewText(e.target.value)}
              onKeyUp={e => e.key === 'Enter' && addTodo()}
              placeholder="Yangi vazifa yozing..."
              maxLength={200}
              className="flex-1 bg-s700 border border-s500 rounded-xl text-zinc-100 text-sm px-4 py-3 outline-none focus:border-brand focus:ring-2 focus:ring-amber-500/20 transition-all"
            />
            <button
              onClick={addTodo}
              className="bg-brand hover:bg-brand-light active:scale-95 text-black font-semibold text-sm px-5 py-3 rounded-xl flex items-center gap-2 whitespace-nowrap hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(245,158,11,0.35)] transition-all"
            >
              <span className="text-base">＋</span> Qo'shish
            </button>
          </div>
          <div className="flex gap-3">
            <select value={newPriority} onChange={e => setNewPriority(e.target.value)}
              className="flex-1 bg-s700 border border-s500 rounded-xl text-zinc-300 text-sm px-4 py-3 outline-none focus:border-brand cursor-pointer transition-colors">
              <option value="high">🔴 Yuqori</option>
              <option value="medium">🟡 O'rta</option>
              <option value="low">🟢 Past</option>
            </select>
            <select value={newCategory} onChange={e => setNewCategory(e.target.value)}
              className="flex-1 bg-s700 border border-s500 rounded-xl text-zinc-300 text-sm px-4 py-3 outline-none focus:border-brand cursor-pointer transition-colors">
              <option value="">📁 Kategoriya</option>
              <option value="Ish">💼 Ish</option>
              <option value="Shaxsiy">👤 Shaxsiy</option>
              <option value="O'qish">📚 O'qish</option>
              <option value="Sport">🏃 Sport</option>
              <option value="Uy">🏠 Uy</option>
            </select>
          </div>
        </div>

        {/* FILTER + QIDIRUV */}
        <div className="flex gap-3 mb-5 flex-wrap">
          <input
            type="text" value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
            placeholder="🔍 Qidiring..."
            className="flex-1 min-w-36 bg-s800 border border-s600 rounded-xl text-zinc-100 text-sm px-4 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-amber-500/20 transition-all"
          />
          <div className="flex gap-2">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`border text-sm px-4 py-2.5 rounded-xl transition-all ${
                  filter === f.key
                    ? 'bg-brand text-black font-semibold border-brand'
                    : 'bg-s800 text-zinc-400 border-s600 hover:border-brand hover:text-brand'
                }`}>
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* VAZIFALAR RO'YXATI */}
        <div className="flex flex-col gap-3">
          {filteredTodos.map(todo => (
            <div
              key={todo.id}
              className={`priority-bar p-${todo.priority} ${todo.done ? 'opacity-50' : ''} bg-s800 border border-s600 rounded-2xl px-5 py-4 flex items-start gap-4 group overflow-hidden hover:border-s500 hover:translate-x-0.5 hover:shadow-[0_8px_40px_rgba(0,0,0,0.6)] transition-all todo-item`}
            >
              {/* Checkbox */}
              <button
                onClick={() => toggleDone(todo.id)}
                className={`w-5 h-5 flex-shrink-0 border-2 rounded-md mt-0.5 flex items-center justify-center text-xs font-bold transition-all cursor-pointer ${
                  todo.done ? 'bg-teal-400 border-teal-400 text-black' : 'border-s500 hover:border-teal-400'
                }`}
              >
                {todo.done && <span>✓</span>}
              </button>

              {/* Content */}
              <div className="flex-1 min-w-0">
                {editingId === todo.id ? (
                  <input
                    ref={editInputRef}
                    type="text"
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    onKeyUp={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit() }}
                    className="w-full bg-s700 border border-brand rounded-lg text-zinc-100 text-sm px-3 py-2 outline-none ring-2 ring-amber-500/20"
                  />
                ) : (
                  <p className={`text-sm leading-relaxed break-words ${todo.done ? 'line-through text-zinc-500' : 'text-zinc-100'}`}>
                    {todo.text}
                  </p>
                )}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    todo.priority === 'high'   ? 'bg-red-500/10 text-red-400' :
                    todo.priority === 'medium' ? 'bg-amber-500/10 text-amber-400' :
                                                 'bg-teal-500/10 text-teal-400'
                  }`}>
                    {priorityLabel(todo.priority)}
                  </span>
                  {todo.category && (
                    <span className="bg-violet-500/10 text-violet-400 text-xs font-semibold px-2 py-0.5 rounded-full">
                      {todo.category}
                    </span>
                  )}
                  <span className="text-zinc-600 text-xs ml-auto">{todo.date}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-1.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                {editingId !== todo.id ? (
                  <button onClick={() => startEdit(todo)}
                    className="w-8 h-8 bg-s700 border border-s500 rounded-lg flex items-center justify-center text-sm hover:border-amber-400 hover:bg-amber-400/10 transition-all">✏️</button>
                ) : (
                  <button onClick={saveEdit}
                    className="w-8 h-8 bg-s700 border border-s500 rounded-lg flex items-center justify-center text-sm hover:border-teal-400 hover:bg-teal-400/10 transition-all">💾</button>
                )}
                <button onClick={() => deleteTodo(todo.id)}
                  className="w-8 h-8 bg-s700 border border-s500 rounded-lg flex items-center justify-center text-sm hover:border-red-400 hover:bg-red-400/10 transition-all">🗑️</button>
              </div>
            </div>
          ))}
        </div>

        {/* BO'SH HOLAT */}
        {filteredTodos.length === 0 && (
          <div className="text-center py-20 text-zinc-600">
            <div className="text-5xl mb-4">{emptyIcon}</div>
            <p className="text-base">{emptyText}</p>
            {!searchQuery && filter === 'all' && (
              <small className="text-sm mt-2 block">Yuqoridagi formadan foydalaning</small>
            )}
          </div>
        )}

        {/* PASTKI PANEL */}
        {todos.length > 0 && (
          <div className="mt-6 flex justify-between items-center flex-wrap gap-3">
            <span className="text-zinc-500 text-sm">{activeCount} ta vazifa qoldi</span>
            <div className="flex gap-2">
              {completedCount > 0 && (
                <button onClick={clearCompleted}
                  className="border border-s600 text-zinc-400 text-xs font-medium px-4 py-2 rounded-xl hover:border-zinc-400 hover:text-zinc-200 transition-all">
                  Bajarilganlarni tozala ({completedCount})
                </button>
              )}
              <button onClick={clearAll}
                className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium px-4 py-2 rounded-xl hover:bg-red-500/20 hover:border-red-400 transition-all">
                🗑️ Hammasini o'chir
              </button>
            </div>
          </div>
        )}

      </div>

      {/* TOAST */}
      {toastVisible && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-s800 border border-s500 text-zinc-100 text-sm font-medium px-6 py-3.5 rounded-2xl shadow-[0_8px_40px_rgba(0,0,0,0.6)] z-50 whitespace-nowrap animate-pop-in">
          {toastMsg}
        </div>
      )}

      {/* TIMER */}
      <TimerModal />
    </div>
  )
}
