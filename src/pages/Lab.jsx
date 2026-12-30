// ============================================
// LAB HUB - v2
// + Steps, Batches (test/production), Unit convert
// + Quick edit stock, 4 decimal display
// ============================================
import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { onFresh } from '../lib/offline'
import {
  RefreshCw, Plus, Minus, Trash2, Edit2, Star, ChevronLeft, ChevronDown, ChevronUp,
  Copy, Search, X, Pin, FlaskConical, Package, StickyNote, Calculator, Settings,
  Play, Undo2, CheckCircle, Layers
} from 'lucide-react'
import { useToast } from '../components/Toast'
import Modal from '../components/Modal'
import Bieu from '../components/shared/Bieu'
import { formatMoney, moneyFull, getLocalDateString, stripVN } from '../lib/helpers'
import {
  getIngredients, createIngredient, updateIngredient, deleteIngredient, updateStock, getIngredient,
  getImports, createImport, markImportArrived, deleteImport,
  getExports, createExport, deleteExport, updateThresholds,
  UNIT_THRESHOLDS, getAlertThreshold,
  getFormulas, createFormula, updateFormula, deleteFormula, duplicateFormula, toggleFavorite,
  addFormulaIngredient, deleteFormulaIngredientsByFormula, reorderFormulas,
  getLabNotes, createLabNote, updateLabNote, deleteLabNote, togglePinNote,
  getBatches, createBatch, deleteBatch, deductStock, undoDeductStock,
  calcFormulaCost, scaleIngredients, formatStock, convertUnit, getConvertibleUnits, ALL_UNITS,
  getLabCategories, createLabCategory, deleteLabCategory, calcFormulaWeight, fmtWeight, updateBatch
} from '../lib/lab'

// ============================================
// MAIN
// ============================================
export default function Lab({ openTarget = null, onTargetDone } = {}) {
  const toast = useToast()
  const toastRef = useRef(toast); toastRef.current = toast
  const [activeTab, setActiveTab] = useState('formulas')
  const [focus, setFocus] = useState(null)        // { type, id, n } — mở thẳng một lô / nguyên liệu từ lịch
  const [ingredients, setIngredients] = useState([])
  const [formulas, setFormulas] = useState([])
  const [notes, setNotes] = useState([])
  const [batches, setBatches] = useState([])
  const [labCategories, setLabCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCategoryMgr, setShowCategoryMgr] = useState(false)

  const loadData = useCallback(async (silent) => {
    if (silent !== true) setLoading(true)
    try {
      const [ing,frm,nts,cats,bat] = await Promise.all([getIngredients(),getFormulas(),getLabNotes(),getLabCategories(),getBatches()])
      setIngredients(ing); setFormulas(frm); setNotes(nts); setLabCategories(cats); setBatches(bat)
    } catch(err) { console.error(err); toastRef.current.error('Lỗi tải dữ liệu') }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { loadData() }, [loadData])
  useEffect(() => onFresh(() => loadData(true)), [loadData])      // có số liệu mới → tải lại lặng lẽ

  const alertCount = ingredients.filter(i => {
    const t = getAlertThreshold(i)
    return t > 0 && Number(i.stock_qty) < t
  }).length

  useEffect(() => {
    if (!openTarget || loading) return
    if (openTarget.type === 'batch') setActiveTab('batches')
    if (openTarget.type === 'ingredient') setActiveTab('ingredients')
    setFocus({ type: openTarget.type, id: openTarget.id, n: Date.now() })
    onTargetDone?.()
  }, [openTarget, loading])                              // eslint-disable-line react-hooks/exhaustive-deps

  const tabs = [
    { id:'formulas',     icon:<FlaskConical size={16}/>, label:'Công thức',   count:formulas.length },
    { id:'ingredients',  icon:<Package size={16}/>,      label:'Nguyên liệu', count:ingredients.length, alert:alertCount },
    { id:'batches',      icon:<Layers size={16}/>,       label:'Lô SX',       count:batches.length },
    { id:'notes',        icon:<StickyNote size={16}/>,   label:'Ghi chú',     count:notes.length },
  ]

  return (
    <div className="pb-4">
      <header className="dau-man bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-800"><Bieu k="lab" size={25}/>Lab Hub</h2>
          <div className="flex items-center gap-1">
<button onClick={() => setShowCategoryMgr(true)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg" title="Cài đặt danh mục"><Settings size={18}/></button>
            <button onClick={loadData} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg"><RefreshCw size={18} className={loading?'animate-spin':''}/></button>
          </div>
        </div>
        <div className="hang-tab max-w-2xl mx-auto px-4 flex gap-1.5 pb-2.5">
          {tabs.map(t => (
            <button key={t.id} onClick={() => { setActiveTab(t.id); setSearch('') }}
              className={`relative flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg text-xs font-medium flex-1 justify-center whitespace-nowrap ${activeTab===t.id?'bg-purple-500 text-white shadow-md':'bg-gray-100 text-gray-600'}`}>
              <span className="flex items-center gap-1">{t.icon}<b className="font-semibold tabular-nums">{t.count}</b></span>{t.label}
              {t.alert>0 && <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">{t.alert}</span>}
            </button>
          ))}
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 mt-3">
        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="bg-white rounded-xl p-4 animate-pulse"><div className="h-4 bg-gray-200 rounded w-1/2 mb-2"/><div className="h-3 bg-gray-100 rounded w-3/4"/></div>)}</div>
        ) : activeTab==='formulas' ? (
          <FormulasTab formulas={formulas} notes={notes} ingredients={ingredients} labCategories={labCategories} search={search} setSearch={setSearch} onRefresh={loadData} toast={toast} />
        ) : activeTab==='ingredients' ? (
          <IngredientsTab ingredients={ingredients} search={search} setSearch={setSearch} onRefresh={loadData} toast={toast} focus={focus?.type === 'ingredient' ? focus : null} />
        ) : activeTab==='batches' ? (
          <BatchesTab batches={batches} formulas={formulas} ingredients={ingredients} search={search} setSearch={setSearch} onRefresh={loadData} toast={toast} focus={focus?.type === 'batch' ? focus : null} />
        ) : (
          <NotesTab notes={notes} formulas={formulas} search={search} setSearch={setSearch} onRefresh={loadData} toast={toast} />
        )}
      </div>

      <LabCategoryManager isOpen={showCategoryMgr} onClose={() => setShowCategoryMgr(false)} categories={labCategories} onChanged={loadData} toast={toast} />
    </div>
  )
}

// Search bar
function SearchBar({ value, onChange, placeholder }) {
  return (
    <div className="relative mb-3">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
      <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        className="w-full pl-9 pr-8 py-2.5 bg-white border border-gray-200 rounded-xl text-sm"/>
      {value && <button onClick={() => onChange('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X size={16}/></button>}
    </div>
  )
}

// ============================================
// FORMULAS TAB
// ============================================
const NOTE_LABEL = { note: 'Ghi chú', personal: 'Cá nhân', experiment: 'Thí nghiệm' }

function FormulasTab({ formulas, notes = [], ingredients, labCategories, search, setSearch, onRefresh, toast }) {
  const [showNotes, setShowNotes] = useState(null)   // id công thức đang xem ghi chú
  const [showForm, setShowForm] = useState(false)
  const [editingFormula, setEditingFormula] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [servingOverrides, setServingOverrides] = useState({})
  const [showBatchForm, setShowBatchForm] = useState(null)
  const [sortBy, setSortBy] = useState('grouped')

  const handleDuplicate = async (f) => {
    if (!confirm(`Sao chép công thức "${f.name}"?`)) return
    try {
      await duplicateFormula(f.id)
      toast.success('Đã sao chép — xem cuối danh sách')
      onRefresh()
    } catch (err) { toast.error('Lỗi: ' + err.message) }
  } // grouped|name_asc|name_desc|newest|oldest
  const [collapsedGroups, setCollapsedGroups] = useState({})
  const [reordering, setReordering] = useState(false)

  // Build grouped or flat list
  const { groups, flatList } = useMemo(() => {
    let list = formulas
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(f => f.name.toLowerCase().includes(s) || f.category?.toLowerCase().includes(s))
    }

    if (sortBy === 'grouped') {
      // Group by category, sort within group by sort_order then name
      const map = {}
      list.forEach(f => {
        const cat = f.category || ''
        if (!map[cat]) map[cat] = []
        map[cat].push(f)
      })
      // Sort each group by sort_order then name
      Object.values(map).forEach(arr => arr.sort((a,b) => (a.sort_order||0)-(b.sort_order||0) || a.name.localeCompare(b.name,'vi')))
      // Sort groups: named categories first (by labCategories order), then empty
      const catOrder = labCategories.map(c => c.name)
      const groupKeys = Object.keys(map).sort((a,b) => {
        if (!a && b) return 1; if (a && !b) return -1
        const ia = catOrder.indexOf(a), ib = catOrder.indexOf(b)
        if (ia>=0 && ib>=0) return ia-ib
        if (ia>=0) return -1; if (ib>=0) return 1
        return a.localeCompare(b,'vi')
      })
      return { groups: groupKeys.map(k => ({ category:k, items:map[k] })), flatList:null }
    }

    // Flat sorted list
    const sorted = [...list]
    switch (sortBy) {
      case 'name_asc': sorted.sort((a,b) => a.name.localeCompare(b.name, 'vi')); break
      case 'name_desc': sorted.sort((a,b) => b.name.localeCompare(a.name, 'vi')); break
      case 'newest': sorted.sort((a,b) => new Date(b.updated_at||b.created_at) - new Date(a.updated_at||a.created_at)); break
      case 'oldest': sorted.sort((a,b) => new Date(a.updated_at||a.created_at) - new Date(b.updated_at||b.created_at)); break
      default: break
    }
    return { groups:null, flatList:sorted }
  }, [formulas, search, sortBy, labCategories])

  const handleDelete = async (f) => {
    if(!confirm(`Xóa "${f.name}"?`)) return
    try { await deleteFormula(f.id); toast.success('Đã xóa'); onRefresh() } catch { toast.error('Lỗi xóa') }
  }
  const handleToggleFav = async (f) => {
    try { await toggleFavorite(f.id, f.is_favorite); onRefresh() } catch { toast.error('Lỗi') }
  }


  const toggleGroup = (cat) => setCollapsedGroups(prev => ({...prev,[cat]:!prev[cat]}))

  // Move formula up/down within its group
  const handleMove = async (groupItems, idx, direction) => {
    const targetIdx = idx + direction
    if (targetIdx < 0 || targetIdx >= groupItems.length) return
    setReordering(true)
    try {
      // Build final order: assign sequential, with swapped positions
      const updates = groupItems.map((f,i) => {
        let newOrder = i
        if (i === idx) newOrder = targetIdx
        else if (i === targetIdx) newOrder = idx
        return { id:f.id, sort_order:newOrder }
      })
      await reorderFormulas(updates)
      onRefresh()
    } catch { toast.error('Lỗi sắp xếp') }
    finally { setReordering(false) }
  }

  const renderFormulaCard = (f, groupItems, idxInGroup) => {
    const isExp = expandedId===f.id
    const serving = servingOverrides[f.id]||f.base_serving
    const items = scaleIngredients(f.items||[], f.base_serving, serving)
    const ingCost = calcFormulaCost(items.map(i => ({...i, quantity:i.scaledQty})))
    const weight  = calcFormulaWeight(items, 'scaledQty')
    const weightTxt = fmtWeight(weight)
    const otherTxt  = Object.entries(weight.other).map(([u, q]) => `${q} ${u}`).join(', ')
    const ratio = serving / (f.base_serving||1)
    const scaledExtra = (f.extra_costs||[]).map(ec => ({...ec, scaled: Math.round((Number(ec.amount)||0)*ratio)}))
    const extraTotal = scaledExtra.reduce((s,ec) => s+ec.scaled, 0)
    const totalCost = ingCost + extraTotal
    const sellPrice = Math.round((f.selling_price||0)*ratio)
    const profit = sellPrice - totalCost

    return (
      <div key={f.id} className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 cursor-pointer active:bg-gray-50" onClick={() => setExpandedId(isExp?null:f.id)}>
          {/* Reorder buttons - only in grouped mode */}
          {sortBy==='grouped' && groupItems && (
            <div className="flex flex-col gap-0.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
              <button onClick={() => handleMove(groupItems, idxInGroup, -1)} disabled={reordering||idxInGroup===0}
                className="w-5 h-5 flex items-center justify-center text-[10px] text-gray-400 hover:text-purple-600 disabled:opacity-20 active:scale-90 rounded">▲</button>
              <button onClick={() => handleMove(groupItems, idxInGroup, 1)} disabled={reordering||idxInGroup===groupItems.length-1}
                className="w-5 h-5 flex items-center justify-center text-[10px] text-gray-400 hover:text-purple-600 disabled:opacity-20 active:scale-90 rounded">▼</button>
            </div>
          )}
          <button onClick={e => { e.stopPropagation(); handleToggleFav(f) }} className={`flex-shrink-0 ${f.is_favorite?'text-yellow-500':'text-gray-300'}`}>
            <Star size={18} fill={f.is_favorite?'currentColor':'none'}/>
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-800 truncate">{f.name}</p>
            <p className="text-xs text-gray-400">
              {sortBy!=='grouped' && f.category && <span className="bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded mr-1">{f.category}</span>}
              {f.items?.length||0} NL
              {weightTxt && <span className="text-gray-600 font-medium"> • {weightTxt}</span>}
              {totalCost>0 && <span> • ~{formatMoney(totalCost)}</span>}
              {f.steps?.length>0 && <span> • {f.steps.length} bước</span>}
              {sellPrice>0 && totalCost>0 && <span className={profit>=0?'text-green-600':'text-red-500'}> • LN {Math.round(profit/totalCost*100)}%</span>}
            </p>
          </div>
          {isExp ? <ChevronUp size={18} className="text-gray-400"/> : <ChevronDown size={18} className="text-gray-400"/>}
        </div>

        {isExp && (
          <div className="border-t border-gray-100 px-4 py-3 space-y-3">
            {f.description && <p className="text-xs text-gray-500 italic">{f.description}</p>}

            {/* Serving calc */}
            <div className="flex items-center gap-2 bg-purple-50 rounded-lg px-3 py-2">
              <Calculator size={14} className="text-purple-500"/>
              <span className="text-xs text-purple-700 font-medium">Serving:</span>
              <button onClick={() => setServingOverrides(s => ({...s,[f.id]:Math.max(1,serving-1)}))} className="w-7 h-7 bg-white rounded-lg text-purple-600 font-bold active:scale-90">−</button>
              <input type="number" inputMode="numeric" value={serving} 
                onFocus={e => e.target.select()}
                onChange={e => { const v = Math.max(1, Number(e.target.value)||1); setServingOverrides(s => ({...s,[f.id]:v})) }}
                className="w-14 text-sm font-bold text-purple-700 text-center bg-white border border-purple-200 rounded-lg py-1.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"/>
              <button onClick={() => setServingOverrides(s => ({...s,[f.id]:serving+1}))} className="w-7 h-7 bg-white rounded-lg text-purple-600 font-bold active:scale-90">+</button>
              {serving!==f.base_serving && <button onClick={() => setServingOverrides(s => ({...s,[f.id]:f.base_serving}))} className="text-[10px] text-purple-500 ml-auto">Reset</button>}
            </div>

            {/* Ingredients */}
            {items.length>0 ? (
              <div className="space-y-1.5">
                {items.map(i => {
                  const ing = i.ingredient
                  const stockInUnit = ing ? convertUnit(ing.stock_qty, ing.unit, i.unit) : null
                  return (
                    <div key={i.id} className="flex items-center justify-between text-sm py-1">
                      <div className="flex-1 min-w-0">
                        <span className="text-gray-700">{ing?.name||'?'}</span>
                        {ing && stockInUnit!==null && <span className="text-[10px] text-gray-400 ml-1.5">(tồn: {formatStock(stockInUnit, i.unit)} {i.unit})</span>}
                        {ing && stockInUnit===null && i.unit!==ing?.unit && <span className="text-[10px] text-red-400 ml-1.5">(⚠ {ing.unit}≠{i.unit})</span>}
                      </div>
                      <span className="font-medium text-gray-800">
                        {i.scaledQty} {i.unit}
                        {ing?.price_per_unit>0 && <span className="text-xs text-gray-400 ml-1">({formatMoney(calcFormulaCost([{...i,quantity:i.scaledQty}]))})</span>}
                      </span>
                    </div>
                  )
                })}
                {(weightTxt || otherTxt) && (
                  <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-100">
                    <span className="text-gray-700 font-bold">Tổng khối lượng</span>
                    <span className="text-right">
                      {weightTxt && <span className="font-bold text-gray-800">{weightTxt}</span>}
                      {otherTxt && (
                        <span className="block text-[10px] text-gray-400">
                          {weightTxt ? '+ ' : ''}{otherTxt}{weightTxt ? ' (không quy đổi được)' : ''}
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {ingCost>0 && <div className={`flex items-center justify-between text-sm font-bold
                  ${(weightTxt || otherTxt) ? 'pt-1' : 'pt-2 border-t border-gray-100'}`}>
                  <span className="text-gray-700">NL</span><span className="text-purple-600">{moneyFull(ingCost)}</span></div>}
              </div>
            ) : <p className="text-xs text-gray-400 italic">Chưa có nguyên liệu</p>}

            {/* Extra costs + Total */}
            {(scaledExtra.length>0 || sellPrice>0) && (
              <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg p-3 space-y-1.5">
                {scaledExtra.length>0 && scaledExtra.map((ec,i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">{ec.name}</span>
                    <span className="font-medium text-gray-700">{moneyFull(ec.scaled)}</span>
                  </div>
                ))}
                {totalCost>0 && (
                  <div className="flex items-center justify-between text-sm pt-1.5 border-t border-purple-200 font-bold">
                    <span className="text-gray-700">💰 Tổng giá vốn</span>
                    <span className="text-purple-700">{moneyFull(totalCost)}</span>
                  </div>
                )}
                {sellPrice>0 && (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">🏷️ Giá bán</span>
                      <span className="font-bold text-blue-600">{moneyFull(sellPrice)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">📊 Lợi nhuận</span>
                      <span className={`font-bold ${profit>=0?'text-green-600':'text-red-600'}`}>{profit>=0?'+':''}{moneyFull(profit)} ({totalCost>0?Math.round(profit/totalCost*100):0}%)</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Steps */}
            {f.steps?.length>0 && (
              <div className="bg-gray-50 rounded-lg p-3">
                <p className="text-xs font-bold text-gray-600 mb-2">📝 Các bước</p>
                <div className="space-y-2">
                  {f.steps.map((s,i) => (
                    <div key={i} className="flex gap-2">
                      <span className="w-5 h-5 bg-purple-100 text-purple-600 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i+1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-700">{s.title}</p>
                        {s.desc && <p className="text-[11px] text-gray-500">{s.desc}</p>}
                        {s.note && <p className="text-[10px] text-amber-600 bg-amber-50 px-2 py-1 rounded mt-0.5">💡 {s.note}</p>}
                        {s.duration>0 && <p className="text-[10px] text-gray-400">⏱ {s.duration} phút</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {f.note && <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">📝 {f.note}</p>}

            {/* Ghi chú liên kết tới công thức này */}
            {(() => {
              const linked = notes.filter(n => n.formula_id === f.id)
              if (linked.length === 0) return null
              const open = showNotes === f.id
              return (
                <div className="bg-amber-50 rounded-lg overflow-hidden">
                  <button onClick={() => setShowNotes(open ? null : f.id)}
                    className="w-full flex items-center gap-2 px-3 py-2 active:bg-amber-100">
                    <StickyNote size={13} className="text-amber-600 flex-shrink-0"/>
                    <span className="text-xs font-medium text-amber-800 flex-1 text-left">
                      {linked.length} ghi chú liên kết
                    </span>
                    <ChevronDown size={13} className={`text-amber-600 transition-transform ${open ? 'rotate-180' : ''}`}/>
                  </button>
                  {open && (
                    <div className="px-3 pb-2 space-y-1.5">
                      {linked.map(n => (
                        <div key={n.id} className="bg-white rounded-lg px-2.5 py-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
                              {NOTE_LABEL[n.type] || 'Ghi chú'}
                            </span>
                            <span className="text-xs font-medium text-gray-800 flex-1 truncate">{n.title}</span>
                            <span className="text-[10px] text-gray-400 flex-shrink-0">
                              {new Date(n.created_at).toLocaleDateString('vi-VN')}
                            </span>
                          </div>
                          {n.content && <p className="text-[11px] text-gray-500 mt-1 whitespace-pre-wrap">{n.content}</p>}
                          {(n.discoveries || []).map((d, k) => (
                            <p key={k} className="text-[11px] text-amber-700 mt-1">💡 {d.text}</p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })()}

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-1">
              <button onClick={() => setShowBatchForm({ ...f, _initServing: serving })} className="flex items-center gap-1 px-3 py-2 bg-green-50 rounded-lg text-xs font-medium text-green-600 active:scale-95"><Play size={14}/> Làm lô</button>
              <button onClick={() => handleDuplicate(f)} className="flex items-center gap-1 px-3 py-2 bg-blue-50 rounded-lg text-xs font-medium text-blue-600 active:scale-95"><Copy size={14}/> Sao chép CT</button>
              <button onClick={() => { setEditingFormula(f); setShowForm(true) }} className="flex items-center gap-1 px-3 py-2 bg-purple-50 rounded-lg text-xs font-medium text-purple-600 active:scale-95"><Edit2 size={14}/> Sửa</button>
              <button onClick={() => handleDelete(f)} className="flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-500 ml-auto active:scale-95"><Trash2 size={14}/></button>
            </div>
          </div>
        )}
      </div>
    )
  }

  const totalFiltered = groups ? groups.reduce((s,g) => s+g.items.length, 0) : (flatList?.length||0)

  return (
    <>
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
          <input type="text" value={search} onChange={e => { setSearch(e.target.value); setExpandedId(null) }} placeholder="Tìm công thức..."
            className="w-full pl-9 pr-8 py-2.5 bg-white border border-gray-200 rounded-xl text-sm"/>
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"><X size={16}/></button>}
        </div>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="px-2 py-2.5 bg-white border border-gray-200 rounded-xl text-xs text-gray-600 min-w-[90px]">
          <option value="grouped">📂 Nhóm</option>
          <option value="name_asc">A → Z</option>
          <option value="name_desc">Z → A</option>
          <option value="newest">Mới nhất</option>
          <option value="oldest">Cũ nhất</option>
        </select>
      </div>

      {totalFiltered===0 ? (
        <div className="bg-white rounded-xl p-8 text-center">
          <Bieu k="lab" size={60} className="mx-auto mb-2"/>
          <p className="text-gray-500 text-sm">{search?'Không tìm thấy':'Chưa có công thức nào'}</p>
          <button onClick={() => { setEditingFormula(null); setShowForm(true) }} className="mt-3 text-purple-600 font-medium text-sm">+ Tạo công thức đầu tiên</button>
        </div>
      ) : groups ? (
        /* Grouped view */
        <div className="space-y-4">
          {groups.map(g => {
            const cat = g.category || 'Chưa phân loại'
            const isCollapsed = collapsedGroups[cat]
            return (
              <div key={cat}>
                {/* Group header */}
                <button onClick={() => toggleGroup(cat)}
                  className="w-full flex items-center gap-2 px-3 py-2 bg-purple-50 rounded-xl mb-2 active:bg-purple-100 transition-colors">
                  <span className="text-sm">{g.category ? '📂' : '📁'}</span>
                  <span className="text-xs font-bold text-purple-700 flex-1 text-left">{cat}</span>
                  <span className="text-[10px] bg-purple-200 text-purple-700 px-1.5 py-0.5 rounded-full font-bold">{g.items.length}</span>
                  <span className={`text-xs text-purple-400 transition-transform ${isCollapsed?'':'rotate-180'}`}>▾</span>
                </button>
                {/* Group items */}
                {!isCollapsed && (
                  <div className="space-y-2 ml-1">
                    {g.items.map((f,idx) => renderFormulaCard(f, g.items, idx))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        /* Flat view */
        <div className="space-y-3">
          {flatList.map(f => renderFormulaCard(f, null, null))}
        </div>
      )}

      <button onClick={() => { setEditingFormula(null); setShowForm(true) }}
        className="fixed right-4 w-12 h-12 bg-purple-500 text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 z-40" style={{bottom:"calc(4.5rem + env(safe-area-inset-bottom, 0px))"}}>
        <Plus size={24}/>
      </button>

      <FormulaForm isOpen={showForm} onClose={() => setShowForm(false)} formula={editingFormula} ingredients={ingredients} labCategories={labCategories} toast={toast} onSaved={onRefresh}/>
      {showBatchForm && <BatchForm isOpen={!!showBatchForm} onClose={() => setShowBatchForm(null)} formula={showBatchForm} ingredients={ingredients} toast={toast} onSaved={onRefresh}/>}
    </>
  )
}

// ============================================
// FORMULA FORM - Steps + Unit dropdown
// ============================================
// ============================================
// CHỌN NGUYÊN LIỆU — gõ để tìm, gợi ý ngay
// ============================================
function IngredientPicker({ value, ingredients, onPick, isOpen, onOpen, onCloseMe }) {
  const open = isOpen
  const setOpen = v => v ? onOpen() : onCloseMe()
  const [query, setQuery] = useState('')
  const [hi,    setHi]    = useState(0)      // dòng đang trỏ tới
  const boxRef = useRef(null)

  const picked = ingredients.find(i => i.id === value)


  const matches = useMemo(() => {
    const q = stripVN(query.trim())
    if (!q) return ingredients.slice(0, 50)
    const scored = []
    ingredients.forEach(i => {
      const name = stripVN(i.name)
      const pos  = name.indexOf(q)
      if (pos === 0)      scored.push([0, i])        // khớp đầu tên — ưu tiên nhất
      else if (pos > 0)   scored.push([1, i])        // khớp giữa tên
      else if (stripVN(i.supplier).includes(q)) scored.push([2, i])  // khớp nhà cung cấp
    })
    return scored.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name, 'vi'))
                 .slice(0, 50).map(x => x[1])
  }, [ingredients, query])

  // Danh sách lọc đổi → đưa con trỏ về đầu, tránh trỏ ra ngoài mảng
  useEffect(() => { setHi(0) }, [query])

  // Cuộn dòng đang trỏ vào tầm nhìn khi bấm mũi tên
  const listRef = useRef(null)
  useEffect(() => {
    listRef.current?.children[hi]?.scrollIntoView?.({ block: 'nearest' })
  }, [hi])

  // Bấm ra ngoài thì đóng
  useEffect(() => {
    if (!open) return
    const onDown = e => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('touchstart', onDown)
    }
  }, [open])

  const choose = (ing) => { onPick(ing.id); setOpen(false); setQuery('') }

  // Gần đáy màn thì xổ lên trên để không bị cắt
  const [up, setUp] = useState(false)
  useEffect(() => {
    if (!open || !boxRef.current) return
    const r = boxRef.current.getBoundingClientRect()
    setUp(window.innerHeight - r.bottom < 240)
  }, [open])

  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, matches.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter' && matches[hi]) { e.preventDefault(); choose(matches[hi]) }
    else if (e.key === 'Escape') setOpen(false)
  }

  const stockOf = (i) => {
    const q = Number(i.stock_qty) || 0
    if (q < 0)   return { txt: 'tồn âm', cls: 'text-red-600 font-semibold' }
    if (q === 0) return { txt: 'hết',    cls: 'text-red-500' }
    const t = getAlertThreshold(i)
    if (t > 0 && q < t) return { txt: `còn ${q} ${i.unit}`, cls: 'text-amber-600' }
    return { txt: `còn ${q} ${i.unit}`, cls: 'text-gray-400' }
  }

  return (
    <div ref={boxRef} className="relative flex-1 min-w-0">
      {!open ? (
        <button onClick={() => { setOpen(true); setQuery(''); setHi(0) }}
          className="w-full px-2 py-2 border border-gray-200 rounded-lg text-xs bg-white text-left truncate">
          {picked ? picked.name : <span className="text-gray-400">Chọn nguyên liệu...</span>}
        </button>
      ) : (
        <input autoFocus value={query} onChange={e => { setQuery(e.target.value); setHi(0) }}
          onKeyDown={onKey} placeholder="Gõ tên nguyên liệu..."
          className="w-full px-2 py-2 border-2 border-purple-400 rounded-lg text-xs bg-white
            focus:outline-none"/>
      )}

      {open && (
        <div ref={listRef}
          className={`absolute z-50 left-0 right-0 bg-white border border-gray-200 rounded-xl
            shadow-lg max-h-56 overflow-y-auto ${up ? 'bottom-full mb-1' : 'mt-1'}`}>
          {matches.length === 0 ? (
            <p className="px-3 py-3 text-xs text-gray-400 text-center">
              Không tìm thấy "{query}"
            </p>
          ) : matches.map((i, n) => {
            const s = stockOf(i)
            return (
              <button key={i.id} onClick={() => choose(i)}
                onMouseEnter={() => setHi(n)}
                className={`w-full px-3 py-2 text-left flex items-center gap-2 border-b border-gray-50
                  last:border-0 ${n === hi ? 'bg-purple-50' : ''} ${i.id === value ? 'font-semibold' : ''}`}>
                <span className="text-xs text-gray-800 flex-1 truncate">{i.name}</span>
                <span className={`text-[10px] flex-shrink-0 ${s.cls}`}>{s.txt}</span>
              </button>
            )
          })}
          {matches.length >= 50 && (
            <p className="px-3 py-1.5 text-[10px] text-gray-400 text-center border-t border-gray-100">
              Còn nữa — gõ thêm để thu hẹp
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function FormulaForm({ isOpen, onClose, formula, ingredients, labCategories, toast, onSaved }) {
  const [openPicker, setOpenPicker] = useState(null)   // chỉ 1 ô gợi ý mở cùng lúc
  const [name, setName] = useState(''); const [description, setDescription] = useState('')
  const [baseServing, setBaseServing] = useState(1); const [category, setCategory] = useState('')
  const [note, setNote] = useState(''); const [items, setItems] = useState([])
  const [steps, setSteps] = useState([]); const [extraCosts, setExtraCosts] = useState([])
  const [sellingPrice, setSellingPrice] = useState(''); const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (formula) {
        setName(formula.name); setDescription(formula.description||'')
        setBaseServing(formula.base_serving); setCategory(formula.category||'')
        setNote(formula.note||'')
        setItems((formula.items||[]).map(i => ({ id:i.id, ingredient_id:i.ingredient?.id||i.ingredient_id, quantity:i.quantity, unit:i.unit })))
        setSteps((formula.steps||[]).map(s => ({...s})))
        setExtraCosts((formula.extra_costs||[]).map(ec => ({...ec})))
        setSellingPrice(String(formula.selling_price||''))
      } else { setName(''); setDescription(''); setBaseServing(1); setCategory(''); setNote(''); setItems([]); setSteps([]); setExtraCosts([]); setSellingPrice('') }
    }
  }, [isOpen, formula])

  const addItem = () => {
    if(!ingredients.length) { toast.error('Thêm nguyên liệu trước!'); return }
    setItems([...items, { ingredient_id:ingredients[0].id, quantity:0, unit:'g' }])
  }
  const updateItem = (idx, field, value) => {
    const n = [...items]; n[idx] = {...n[idx],[field]:value}
    if (field==='ingredient_id') { const ing=ingredients.find(i=>i.id===value); if(ing) n[idx].unit=ing.unit }
    setItems(n)
  }
  const addStep = () => setSteps([...steps, { title:'', desc:'', note:'', duration:0 }])
  const updateStep = (idx, field, value) => { const n=[...steps]; n[idx]={...n[idx],[field]:value}; setSteps(n) }
  const addExtraCost = () => setExtraCosts([...extraCosts, { name:'', amount:0 }])
  const updateExtraCost = (idx, field, value) => { const n=[...extraCosts]; n[idx]={...n[idx],[field]:value}; setExtraCosts(n) }

  const handleSave = async () => {
    if(!name.trim()) { toast.error('Nhập tên'); return }
    setSaving(true)
    try {
      const cleanSteps = steps.filter(s => s.title.trim()).map((s,i) => ({...s, order:i+1}))
      const cleanExtra = extraCosts.filter(ec => ec.name.trim() && Number(ec.amount)>0).map(ec => ({name:ec.name.trim(), amount:Number(ec.amount)}))
      let fId
      if (formula) {
        await updateFormula(formula.id, { name:name.trim(), description, base_serving:baseServing, category, note, steps:cleanSteps, extra_costs:cleanExtra, selling_price:Number(sellingPrice)||0 })
        fId = formula.id
        await deleteFormulaIngredientsByFormula(fId)
      } else {
        const c = await createFormula({ name:name.trim(), description, base_serving:baseServing, category, note, steps:cleanSteps, extra_costs:cleanExtra, selling_price:Number(sellingPrice)||0 })
        fId = c.id
      }
      for (let i=0; i<items.length; i++) {
        if (items[i].quantity>0) await addFormulaIngredient({ formula_id:fId, ingredient_id:items[i].ingredient_id, quantity:items[i].quantity, unit:items[i].unit, sort_order:i })
      }
      toast.success(formula?'Đã cập nhật':'Đã tạo'); onClose(); onSaved()
    } catch(err) { toast.error('Lỗi: '+err.message) }
    finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={formula?'Sửa công thức':'🧪 Tạo công thức'}>
      <div className="space-y-4 p-5">
        <div><label className="text-xs text-gray-500 mb-1 block">Tên *</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Ví dụ: Serum Vitamin C" className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm" autoFocus/></div>
        <div className="flex gap-2">
          <div className="flex-1"><label className="text-xs text-gray-500 mb-1 block">Phân loại</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm bg-white">
              <option value="">-- Chọn --</option>{labCategories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select></div>
          <div className="w-24"><label className="text-xs text-gray-500 mb-1 block">Serving</label>
            <input type="number" inputMode="numeric" value={baseServing} min={1} 
              onFocus={e => e.target.select()}
              onChange={e => setBaseServing(Math.max(1,Number(e.target.value)))} 
              className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm text-center"/></div>
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Mô tả</label>
          <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="Mô tả ngắn..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm"/></div>

        {/* Ingredients */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-500 font-bold">Nguyên liệu</label>
            <button onClick={addItem} className="flex items-center gap-1 text-xs text-purple-600 font-medium px-2 py-1 hover:bg-purple-50 rounded-lg active:scale-95"><Plus size={14}/> Thêm</button>
          </div>
          {items.length===0 ? <p className="text-xs text-gray-400 text-center py-3">Bấm "Thêm" để thêm nguyên liệu</p> : (
            <div className="space-y-2">{items.map((item,idx) => {
              const ing = ingredients.find(i => i.id===item.ingredient_id)
              const convUnits = ing ? getConvertibleUnits(ing.unit) : [item.unit]
              const allUnits = [...new Set([...convUnits, item.unit, ...(ing?[ing.unit]:[]) ])]
              return (
                <div key={idx} className="flex items-center gap-1.5 bg-gray-50 rounded-lg p-2">
                  <IngredientPicker value={item.ingredient_id} ingredients={ingredients}
                    isOpen={openPicker === idx}
                    onOpen={() => setOpenPicker(idx)}
                    onCloseMe={() => setOpenPicker(p => p === idx ? null : p)}
                    onPick={id => updateItem(idx, 'ingredient_id', id)}/>
                  <input type="number" inputMode="decimal" value={item.quantity||''} onChange={e => updateItem(idx,'quantity',Number(e.target.value))}
                    placeholder="0" className="w-16 px-2 py-2 border border-gray-200 rounded-lg text-xs text-center"/>
                  <select value={item.unit} onChange={e => updateItem(idx,'unit',e.target.value)}
                    className="w-14 px-1 py-2 border border-gray-200 rounded-lg text-xs bg-white">
                    {allUnits.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <button onClick={() => setItems(items.filter((_,i) => i!==idx))} className="p-1 text-red-400 active:scale-90"><X size={16}/></button>
                </div>
              )
            })}</div>
          )}
        </div>

        {/* Steps */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-500 font-bold">Các bước</label>
            <button onClick={addStep} className="flex items-center gap-1 text-xs text-purple-600 font-medium px-2 py-1 hover:bg-purple-50 rounded-lg active:scale-95"><Plus size={14}/> Thêm</button>
          </div>
          {steps.length===0 ? <p className="text-xs text-gray-400 text-center py-2">Tùy chọn: thêm các bước thực hiện</p> : (
            <div className="space-y-2">{steps.map((s,idx) => (
              <div key={idx} className="bg-gray-50 rounded-lg p-2.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 bg-purple-100 text-purple-600 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0">{idx+1}</span>
                  <input type="text" value={s.title} onChange={e => updateStep(idx,'title',e.target.value)} placeholder="Tên bước *"
                    className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs"/>
                  <input type="number" value={s.duration||''} onChange={e => updateStep(idx,'duration',Number(e.target.value))} placeholder="phút"
                    className="w-14 px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-center"/>
                  <button onClick={() => setSteps(steps.filter((_,i)=>i!==idx))} className="p-1 text-red-400 active:scale-90"><X size={14}/></button>
                </div>
                <input type="text" value={s.desc||''} onChange={e => updateStep(idx,'desc',e.target.value)} placeholder="Mô tả chi tiết..."
                  className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs"/>
                <input type="text" value={s.note||''} onChange={e => updateStep(idx,'note',e.target.value)} placeholder="💡 Ghi chú / mẹo..."
                  className="w-full px-2 py-1.5 border border-amber-200 rounded-lg text-xs bg-amber-50"/>
              </div>
            ))}</div>
          )}
        </div>

        {/* Extra Costs */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-500 font-bold">Chi phí khác</label>
            <button onClick={addExtraCost} className="flex items-center gap-1 text-xs text-purple-600 font-medium px-2 py-1 hover:bg-purple-50 rounded-lg active:scale-95"><Plus size={14}/> Thêm</button>
          </div>
          {extraCosts.length===0 ? <p className="text-xs text-gray-400 text-center py-2">Bao bì, nhân công, vận chuyển...</p> : (
            <div className="space-y-2">{extraCosts.map((ec,idx) => (
              <div key={idx} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                <input type="text" value={ec.name} onChange={e => updateExtraCost(idx,'name',e.target.value)} placeholder="Tên chi phí"
                  className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs"/>
                <div className="relative w-24">
                  <input type="number" inputMode="numeric" value={ec.amount||''} onChange={e => updateExtraCost(idx,'amount',e.target.value)} placeholder="0"
                    className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-right pr-6"/>
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-400">đ</span>
                </div>
                <button onClick={() => setExtraCosts(extraCosts.filter((_,i)=>i!==idx))} className="p-1 text-red-400 active:scale-90"><X size={14}/></button>
              </div>
            ))}</div>
          )}
        </div>

        {/* Selling Price */}
        <div>
          <label className="text-xs text-gray-500 mb-1 block">🏷️ Giá bán dự kiến (cho {baseServing} serving)</label>
          <div className="relative">
            <input type="number" inputMode="numeric" value={sellingPrice} onChange={e => setSellingPrice(e.target.value)} placeholder="0"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm text-right pr-8"/>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">đ</span>
          </div>
        </div>

        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú chung</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Mẹo, lưu ý..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>

        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSave} disabled={saving||!name.trim()} className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">{saving?'...':(formula?'Cập nhật':'Tạo')}</button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// BATCH FORM — làm lô từ công thức (luôn trừ kho)
// ============================================
function BatchForm({ isOpen, onClose, formula, ingredients, toast, onSaved }) {
  const [serving, setServing] = useState(formula?._initServing || formula?.base_serving || 1)
  const [batchItems, setBatchItems] = useState([])
  const [note, setNote] = useState(''); const [result, setResult] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen && formula) {
      setServing(formula._initServing || formula.base_serving || 1); setNote(''); setResult('')
      const scaled = scaleIngredients(formula.items||[], formula.base_serving, formula.base_serving)
      setBatchItems(scaled.map(i => ({ ingredient_id:i.ingredient?.id||i.ingredient_id, name:i.ingredient?.name||'?', quantity:i.scaledQty, unit:i.unit, stockUnit:i.ingredient?.unit, stockQty:i.ingredient?.stock_qty||0 })))
    }
  }, [isOpen, formula])

  // Rescale
  useEffect(() => {
    if (!formula) return
    const scaled = scaleIngredients(formula.items||[], formula.base_serving, serving)
    setBatchItems(prev => scaled.map((i,idx) => ({ ...prev[idx], quantity:i.scaledQty })))
  }, [serving])

  const cost = useMemo(() => {
    const ingCost = batchItems.reduce((sum, bi) => {
      const ing = ingredients.find(i => i.id===bi.ingredient_id)
      if (!ing || !ing.price_per_unit) return sum
      const conv = convertUnit(bi.quantity, bi.unit, ing.unit)
      if (conv===null) return sum + (bi.quantity * ing.price_per_unit)
      return sum + (conv * ing.price_per_unit)
    }, 0)
    const ratio = serving / (formula?.base_serving||1)
    const extraTotal = (formula?.extra_costs||[]).reduce((s,ec) => s + Math.round((Number(ec.amount)||0)*ratio), 0)
    return ingCost + extraTotal
  }, [batchItems, ingredients, serving, formula])

  const handleSave = async () => {
    // Check âm tồn kho — cả Thử và Thật đều trừ kho
    const negatives = batchItems.filter(bi => {
      const conv = convertUnit(bi.quantity, bi.unit, bi.stockUnit)
      return conv !== null && (bi.stockQty - conv) < 0
    }).map(bi => bi.name)
    if (negatives.length > 0) {
      if (!confirm(`⚠️ Tồn kho sẽ âm cho: ${negatives.join(', ')}\n\nVẫn tiếp tục trừ kho?`)) return
    }
    setSaving(true)
    let saved = null
    try {
      const batch = saved = await createBatch({
        formula_id:formula.id, type:'production', serving,
        items:batchItems.map(bi => ({ingredient_id:bi.ingredient_id, quantity:bi.quantity, unit:bi.unit})),
        cost, note, result
      })
      const errs = await deductStock(batch.id, batchItems, ingredients)
      if (errs.length>0) toast.error('Lỗi convert: '+errs.join(', '))
      else toast.success('✓ Đã làm lô — đã trừ kho')
      onClose(); onSaved()
    } catch(err) {
      if (saved) {
        toast.error('⚠ Đã lưu lô nhưng trừ kho chưa xong — kiểm tra tồn kho rồi xoá lô làm lại nếu cần')
        onClose(); onSaved()
      } else toast.error('✕ Không lưu được: ' + (err.message || 'lỗi không rõ'))
    }
    finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`🧪 Làm lô: ${formula?.name||''}`}>
      <div className="space-y-4 p-5">
        <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg">⚠️ Bấm Làm sẽ trừ tồn kho nguyên liệu. Làm nhầm thì vào tab Lô SX bấm ↶ để hoàn lại.</p>

        {/* Serving */}
        <div className="flex items-center gap-2 bg-purple-50 rounded-lg px-3 py-2">
          <span className="text-xs text-purple-700 font-medium">Serving:</span>
          <button onClick={() => setServing(Math.max(1,serving-1))} className="w-7 h-7 bg-white rounded-lg text-purple-600 font-bold active:scale-90">−</button>
          <input type="number" inputMode="numeric" value={serving} 
            onFocus={e => e.target.select()}
            onChange={e => setServing(Math.max(1, Number(e.target.value)||1))}
            className="w-14 text-sm font-bold text-purple-700 text-center bg-white border border-purple-200 rounded-lg py-1.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"/>
          <button onClick={() => setServing(serving+1)} className="w-7 h-7 bg-white rounded-lg text-purple-600 font-bold active:scale-90">+</button>
        </div>

        {/* Items preview */}
        <div className="space-y-1.5">
          {batchItems.map((bi,idx) => {
            const conv = convertUnit(bi.quantity, bi.unit, bi.stockUnit)
            const stockAfter = conv!==null ? bi.stockQty - conv : null
            const canConvert = conv!==null
            return (
              <div key={idx} className="flex items-center justify-between text-xs bg-gray-50 rounded-lg px-3 py-2">
                <span className="text-gray-700 font-medium">{bi.name}</span>
                <div className="text-right">
                  <span className="font-bold">{bi.quantity} {bi.unit}</span>
                  {canConvert
                    ? <p className={`text-[10px] ${stockAfter<0?'text-red-500':'text-green-600'}`}>Tồn: {formatStock(bi.stockQty, bi.stockUnit)} → {formatStock(stockAfter, bi.stockUnit)} {bi.stockUnit}</p>
                    : <p className="text-[10px] text-red-500">⚠ Không convert {bi.unit}→{bi.stockUnit}</p>}
                </div>
              </div>
            )
          })}
          {(() => { const w = fmtWeight(calcFormulaWeight(batchItems)); return w ? (
            <div className="flex items-center justify-between text-xs pt-1.5 border-t border-gray-200 font-bold">
              <span>Tổng khối lượng</span><span className="text-gray-800">{w}</span>
            </div>) : null })()}
          {cost>0 && <div className="flex items-center justify-between text-xs font-bold"><span>Chi phí</span><span className="text-purple-600">{moneyFull(cost)}</span></div>}
        </div>

        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú</label>
          <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="Ví dụ: Giảm glycerin 10%..." className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Kết quả / Đánh giá</label>
          <textarea value={result} onChange={e => setResult(e.target.value)} rows={2} placeholder="Ví dụ: Hơi đặc, cần thêm nước..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>

        <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-3 bg-white border-t border-gray-100 flex gap-2"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98 bg-green-500">
            {saving?'Đang làm...':'🧪 Làm + trừ kho'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// LÀM NHANH — không cần công thức, chọn nguyên liệu rồi làm luôn
// ============================================
function QuickBatchForm({ isOpen, onClose, ingredients, toast, onSaved }) {
  const blank = () => ({ ingredient_id: '', quantity: '', unit: 'g' })
  const [name,   setName]   = useState('')
  const [items,  setItems]  = useState([blank()])
  const [note,   setNote]   = useState('')
  const [result, setResult] = useState('')
  const [saving, setSaving] = useState(false)
  const [openPicker, setOpenPicker] = useState(null)

  useEffect(() => {
    if (!isOpen) return
    setName(''); setItems([blank()]); setNote(''); setResult(''); setOpenPicker(0)
  }, [isOpen])

  const update = (idx, field, value) => setItems(prev => {
    const n = [...prev]; n[idx] = { ...n[idx], [field]: value }
    if (field === 'ingredient_id') {
      const ing = ingredients.find(i => i.id === value)
      if (ing) n[idx].unit = ing.unit
    }
    return n
  })
  const addRow = () => { setItems(prev => [...prev, blank()]); setOpenPicker(items.length) }
  const removeRow = idx => { setOpenPicker(null); setItems(prev => prev.length > 1 ? prev.filter((_, i) => i !== idx) : [blank()]) }

  // Dòng hợp lệ: đã chọn nguyên liệu và có số lượng > 0
  const valid = useMemo(() => items.filter(it => it.ingredient_id && Number(it.quantity) > 0), [items])

  // Tổng cần dùng theo từng nguyên liệu (gộp dòng trùng) để xem trước tồn kho sau khi làm
  const preview = useMemo(() => {
    const map = {}
    valid.forEach(it => {
      const ing = ingredients.find(i => i.id === it.ingredient_id)
      if (!ing) return
      const conv = convertUnit(Number(it.quantity), it.unit, ing.unit)
      if (!map[ing.id]) map[ing.id] = { ing, need: 0, bad: false }
      if (conv === null) map[ing.id].bad = true
      else map[ing.id].need += conv
    })
    return Object.values(map)
  }, [valid, ingredients])

  const cost = useMemo(() => preview.reduce((s, p) =>
    s + (p.bad ? 0 : p.need * (Number(p.ing.price_per_unit) || 0)), 0), [preview])

  const weightTxt = useMemo(() => fmtWeight(calcFormulaWeight(valid.map(v => ({ ...v, quantity: Number(v.quantity) })))), [valid])

  const handleSave = async () => {
    if (valid.length === 0) { toast.error('Chọn ít nhất một nguyên liệu và nhập số lượng'); return }
    const bad = preview.filter(p => p.bad).map(p => p.ing.name)
    if (bad.length) { toast.error('Đơn vị không đổi được sang đơn vị tồn kho: ' + bad.join(', ')); return }
    const neg = preview.filter(p => (Number(p.ing.stock_qty) || 0) - p.need < 0).map(p => p.ing.name)
    if (neg.length && !confirm(`⚠️ Tồn kho sẽ âm cho: ${neg.join(', ')}\n\nVẫn làm và trừ kho?`)) return

    setSaving(true)
    let saved = null
    try {
      const d = new Date()
      const autoName = `Làm nhanh ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`
      const batchItems = valid.map(v => ({ ingredient_id: v.ingredient_id, quantity: Number(v.quantity), unit: v.unit }))
      const batch = saved = await createBatch({
        formula_id: null, name: name.trim() || autoName, type: 'production', serving: 1,
        items: batchItems, cost: Math.round(cost), note, result,
      })
      const errs = await deductStock(batch.id, batchItems, ingredients)
      if (errs.length) toast.error('Đã lưu lô nhưng có lỗi: ' + errs.join(', '))
      else toast.success('✓ Đã làm — đã trừ kho')
      onClose(); onSaved()
    } catch (err) {
      const m = err.message || ''
      if (saved) {
        // Lô đã lưu nhưng trừ kho giữa chừng bị lỗi (thường do mất mạng)
        toast.error('⚠ Đã lưu lô nhưng trừ kho chưa xong — kiểm tra tồn kho rồi xoá lô làm lại nếu cần')
        onClose(); onSaved()
      } else {
        toast.error(/formula_id|column .*name/i.test(m)
          ? '✕ Cần chạy migration_quick_batch.sql trong Supabase trước'
          : '✕ Không lưu được: ' + m)
      }
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="⚡ Làm nhanh">
      <div className="space-y-4 p-5">
        <p className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg leading-relaxed">
          Không cần công thức — chọn nguyên liệu, nhập lượng rồi bấm Làm. Tồn kho được trừ ngay,
          lô lưu ở tab <b>Lô SX</b>.
        </p>

        <div>
          <label className="text-xs text-gray-500 mb-1 block">Tên lần làm <span className="text-gray-300">— tuỳ chọn</span></label>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="Ví dụ: Thử trà gừng sả"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm"/>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs text-gray-500">Nguyên liệu</label>
            {weightTxt && <span className="text-[11px] text-gray-500">Tổng: <b>{weightTxt}</b></span>}
          </div>
          <div className="space-y-2">
            {items.map((it, idx) => {
              const ing = ingredients.find(i => i.id === it.ingredient_id)
              const units = ing ? [...new Set([...getConvertibleUnits(ing.unit), ing.unit])] : ALL_UNITS
              return (
                <div key={idx} className="flex items-center gap-1.5">
                  <IngredientPicker value={it.ingredient_id} ingredients={ingredients}
                    isOpen={openPicker === idx}
                    onOpen={() => setOpenPicker(idx)}
                    onCloseMe={() => setOpenPicker(p => p === idx ? null : p)}
                    onPick={id => update(idx, 'ingredient_id', id)}/>
                  <input type="number" inputMode="decimal" value={it.quantity}
                    onChange={e => update(idx, 'quantity', e.target.value)} placeholder="SL"
                    className="w-16 px-2 py-2 border border-gray-200 rounded-lg text-xs text-center"/>
                  <select value={it.unit} onChange={e => update(idx, 'unit', e.target.value)}
                    className="w-16 px-1 py-2 border border-gray-200 rounded-lg text-xs bg-white">
                    {units.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                  <button onClick={() => removeRow(idx)} className="p-1.5 text-gray-300 hover:text-red-500 active:scale-90">
                    <X size={15}/>
                  </button>
                </div>
              )
            })}
          </div>
          <button onClick={addRow}
            className="mt-2 w-full py-2 border-2 border-dashed border-gray-200 rounded-xl text-xs text-purple-600 font-medium active:scale-98">
            + Thêm nguyên liệu
          </button>
        </div>

        {preview.length > 0 && (
          <div className="space-y-1">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Tồn kho sau khi làm</p>
            {preview.map(({ ing, need, bad }) => {
              const after = (Number(ing.stock_qty) || 0) - need
              return (
                <div key={ing.id} className="flex justify-between text-xs bg-gray-50 rounded-lg px-3 py-1.5">
                  <span className="text-gray-700">{ing.name}</span>
                  {bad
                    ? <span className="text-red-500">⚠ không đổi được đơn vị</span>
                    : <span className={after < 0 ? 'text-red-500 font-semibold' : 'text-green-600'}>
                        {formatStock(ing.stock_qty, ing.unit)} → {formatStock(after, ing.unit)} {ing.unit}
                      </span>}
                </div>
              )
            })}
            {cost > 0 && (
              <div className="flex justify-between text-xs font-bold pt-1.5 border-t border-gray-200">
                <span>Chi phí</span><span className="text-purple-600">{moneyFull(cost)}</span>
              </div>
            )}
          </div>
        )}

        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú</label>
          <input value={note} onChange={e => setNote(e.target.value)} placeholder="Ví dụ: thử tăng gừng..."
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Kết quả / Đánh giá</label>
          <textarea value={result} onChange={e => setResult(e.target.value)} rows={2} placeholder="Ví dụ: vị cay nhẹ, ổn..."
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm resize-none"/></div>

        <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-3 bg-white border-t border-gray-100 flex gap-2"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSave} disabled={saving || valid.length === 0}
            className="flex-1 py-3 bg-green-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-40 active:scale-98">
            {saving ? 'Đang làm...' : `⚡ Làm (${valid.length} NL)`}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// BATCHES TAB
// ============================================
function BatchesTab({ batches, formulas, ingredients, search, setSearch, onRefresh, toast, focus = null }) {
  const [showQuick, setShowQuick] = useState(false)
  const [editNote,  setEditNote]  = useState(null)
  const [view,      setView]      = useState('list')     // list | summary
  const [period,    setPeriod]    = useState('all')      // month | 3m | year | all
  const [sortBy,    setSortBy]    = useState('newest')
  const [groupKey,  setGroupKey]  = useState(null)       // đang xem lô của 1 loại
  const [hl, setHl] = useState(null)                     // lô đang được tô sáng (mở từ lịch)
  // Mở từ lịch: bỏ mọi bộ lọc để chắc chắn lô hiện ra, cuộn tới và tô sáng vài giây
  useEffect(() => {
    if (!focus) return
    setView('list'); setPeriod('all'); setGroupKey(null); setSearch('')
    setHl(focus.id)
    const t1 = setTimeout(() => document.getElementById('batch-' + focus.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120)
    const t2 = setTimeout(() => setHl(null), 3500)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [focus?.n])                                          // eslint-disable-line react-hooks/exhaustive-deps

  // Tên hiển thị + khoá gom nhóm cho mỗi lô
  const fName = useMemo(() => {
    const m = {}; formulas.forEach(f => { m[f.id] = f.name }); return m
  }, [formulas])
  const labelOf = b => fName[b.formula_id] || b.name || (b.formula_id ? '(công thức đã xoá)' : 'Làm nhanh')
  const keyOf   = b => b.formula_id ? 'f:' + b.formula_id : 'q:' + (b.name || 'Làm nhanh')

  // Mốc bắt đầu của khoảng thời gian
  const since = useMemo(() => {
    const d = new Date()
    if (period === 'month') return new Date(d.getFullYear(), d.getMonth(), 1)
    if (period === '3m')    return new Date(d.getFullYear(), d.getMonth() - 2, 1)
    if (period === 'year')  return new Date(d.getFullYear(), 0, 1)
    return null
  }, [period])

  const filtered = useMemo(() => {
    let list = batches
    if (since) list = list.filter(b => new Date(b.created_at) >= since)
    if (groupKey) list = list.filter(b => keyOf(b) === groupKey)
    if (search) {
      const s = stripVN(search)
      list = list.filter(b => stripVN(labelOf(b)).includes(s) || stripVN(b.note).includes(s) || stripVN(b.result).includes(s))
    }
    const wOf = b => calcFormulaWeight(b.items || []).g
    const by = {
      newest: (a, b) => new Date(b.created_at) - new Date(a.created_at),
      oldest: (a, b) => new Date(a.created_at) - new Date(b.created_at),
      weight: (a, b) => wOf(b) - wOf(a),
      cost:   (a, b) => (Number(b.cost) || 0) - (Number(a.cost) || 0),
    }[sortBy] || ((a, b) => new Date(b.created_at) - new Date(a.created_at))
    return [...list].sort(by)
  }, [batches, search, since, groupKey, sortBy, fName])

  // Gom theo loại: mỗi công thức (hoặc mỗi tên làm nhanh) một dòng
  const summary = useMemo(() => {
    const g = {}
    filtered.forEach(b => {
      const k = keyOf(b)
      if (!g[k]) g[k] = { key: k, label: labelOf(b), quick: !b.formula_id,
                          lots: 0, serving: 0, g: 0, ml: 0, cost: 0, last: null }
      const w = calcFormulaWeight(b.items || [])
      const x = g[k]
      x.lots += 1
      x.serving += Number(b.serving) || 0
      x.g += w.g; x.ml += w.ml
      x.cost += Number(b.cost) || 0
      const t = new Date(b.created_at)
      if (!x.last || t > x.last) x.last = t
    })
    const rows = Object.values(g)
    const by = {
      newest: (a, b) => b.last - a.last,
      oldest: (a, b) => a.last - b.last,
      weight: (a, b) => (b.g + b.ml) - (a.g + a.ml),
      cost:   (a, b) => b.cost - a.cost,
      lots:   (a, b) => b.lots - a.lots,
      name:   (a, b) => a.label.localeCompare(b.label, 'vi'),
    }[sortBy] || ((a, b) => (b.g + b.ml) - (a.g + a.ml))
    return rows.sort(by)
  }, [filtered, sortBy, fName])

  // Tổng khối lượng + chi phí của các lô đang hiện; chỉ tính lại khi danh sách đổi
  const tong = useMemo(() => {
    const t = filtered.reduce((acc, b) => {
      const w = calcFormulaWeight(b.items || [])
      acc.g += w.g; acc.ml += w.ml
      acc.cost += Number(b.cost) || 0
      return acc
    }, { g: 0, ml: 0, cost: 0 })
    return { ...t, weightTxt: fmtWeight(t) }
  }, [filtered])

  const handleUndo = async (b) => {
    if(!b.stock_deducted) { toast.error('Lô này chưa trừ kho'); return }
    if(!confirm('Hoàn lại tồn kho cho lô này?')) return
    try { await undoDeductStock(b.id, b.items, ingredients); toast.success('Đã hoàn tồn'); onRefresh() }
    catch(err) { toast.error('Lỗi: '+err.message) }
  }

  const handleDelete = async (b) => {
    if(b.stock_deducted) { toast.error('Cần hoàn tồn trước khi xóa'); return }
    if(!confirm('Xóa lô này?')) return
    try { await deleteBatch(b.id); toast.success('Đã xóa'); onRefresh() } catch { toast.error('Lỗi') }
  }

  return (
    <>
      <button onClick={() => setShowQuick(true)}
        className="w-full mb-3 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl
          font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-98">
        ⚡ Làm nhanh — không cần công thức
      </button>
      <QuickBatchForm isOpen={showQuick} onClose={() => setShowQuick(false)}
        ingredients={ingredients} toast={toast} onSaved={onRefresh}/>
      <BatchNoteModal batch={editNote} onClose={() => setEditNote(null)}
        onSaved={() => { setEditNote(null); onRefresh() }} toast={toast}/>
      <SearchBar value={search} onChange={setSearch} placeholder="Tìm lô sản xuất..."/>

      {/* Danh sách / Tổng hợp */}
      <div className="flex gap-1.5 mb-2">
        {[['list','Danh sách lô'],['summary','Tổng hợp theo loại']].map(([id, lbl]) => (
          <button key={id} onClick={() => { setView(id); setGroupKey(null) }}
            className={`flex-1 py-2 rounded-xl text-xs font-medium border active:scale-98
              ${view === id ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200'}`}>
            {lbl}
          </button>
        ))}
      </div>

      {/* Thời gian + sắp xếp */}
      <div className="flex gap-1.5 mb-2">
        <select value={period} onChange={e => setPeriod(e.target.value)}
          className="flex-1 px-2.5 py-2 text-xs border border-gray-200 rounded-xl bg-white text-gray-700">
          <option value="month">Tháng này</option>
          <option value="3m">3 tháng gần đây</option>
          <option value="year">Năm nay</option>
          <option value="all">Tất cả</option>
        </select>
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="flex-1 px-2.5 py-2 text-xs border border-gray-200 rounded-xl bg-white text-gray-700">
          <option value="newest">Mới làm nhất</option>
          <option value="oldest">Cũ nhất</option>
          <option value="weight">Khối lượng nhiều nhất</option>
          <option value="cost">Chi phí cao nhất</option>
          {view === 'summary' && <option value="lots">Làm nhiều lô nhất</option>}
          {view === 'summary' && <option value="name">Theo tên A → Z</option>}
        </select>
      </div>

      {/* Đang xem lô của một loại → nút quay lại tổng hợp */}
      {groupKey && (
        <button onClick={() => { setGroupKey(null); setView('summary') }}
          className="w-full mb-2 px-3 py-2 bg-purple-50 text-purple-700 rounded-xl text-xs font-medium text-left active:scale-98">
          ← Về tổng hợp · đang xem: <b>{filtered[0] ? labelOf(filtered[0]) : ''}</b>
        </button>
      )}

      {filtered.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 mb-2 bg-gray-50 rounded-xl text-xs">
          <span className="text-gray-500">
            {filtered.length} lô{view === 'summary' ? ` · ${summary.length} loại` : ''}
          </span>
          {tong.weightTxt && <span className="font-semibold text-gray-700">{tong.weightTxt}</span>}
          {tong.cost > 0 && <span className="font-semibold text-purple-600 ml-auto">{formatMoney(tong.cost)}</span>}
        </div>
      )}

      {/* Bảng tổng hợp theo loại */}
      {view === 'summary' && (
        summary.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center text-sm text-gray-400">
            Không có lô nào trong khoảng thời gian này
          </div>
        ) : (
          <div className="space-y-2">
            {summary.map(r => {
              const wTxt = fmtWeight({ g: r.g, ml: r.ml })
              const pct  = tong.g + tong.ml > 0 ? ((r.g + r.ml) / (tong.g + tong.ml)) * 100 : 0
              return (
                <button key={r.key} onClick={() => { setGroupKey(r.key); setView('list') }}
                  className="w-full bg-white rounded-xl shadow-sm p-3 text-left active:scale-98">
                  <div className="flex items-center gap-2">
                    <span className="text-base flex-shrink-0">{r.quick ? '⚡' : '🧪'}</span>
                    <span className="text-sm font-medium text-gray-800 flex-1 truncate">{r.label}</span>
                    <span className="text-sm font-bold text-gray-800 flex-shrink-0">{wTxt || '—'}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
                    <div className="h-full bg-purple-400 rounded-full" style={{ width: `${Math.max(pct, 2)}%` }}/>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5 text-[11px] text-gray-500">
                    <span>{r.lots} lô</span>
                    {!r.quick && r.serving > 0 && <span>· {r.serving} serving</span>}
                    {r.cost > 0 && <span>· {formatMoney(r.cost)}</span>}
                    <span className="ml-auto text-gray-400">gần nhất {r.last.toLocaleDateString('vi-VN')}</span>
                  </div>
                </button>
              )
            })}
          </div>
        )
      )}
      {view === 'list' && (filtered.length===0 ? (
        <div className="bg-white rounded-xl p-8 text-center">
          <Bieu k="lab" size={60} className="mx-auto mb-2"/>
          <p className="text-gray-500 text-sm">
            {search ? 'Không tìm thấy' : batches.length > 0 ? 'Không có lô nào trong khoảng thời gian này' : 'Chưa có lô nào'}
          </p>
          <p className="text-xs text-gray-400 mt-1">Bấm ⚡ Làm nhanh, hoặc vào Công thức → Mở rộng → "Làm lô"</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(b => {
            const f = formulas.find(fm => fm.id===b.formula_id)
            const isQuick = !b.formula_id
            return (
              <div key={b.id} id={'batch-' + b.id} className={`bg-white rounded-xl px-4 py-3 shadow-sm transition-shadow ${hl === b.id ? 'ring-2 ring-purple-500' : ''}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-lg flex-shrink-0 ${isQuick?'bg-amber-50':'bg-green-50'}`}>
                    {isQuick?'⚡':'🧪'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-gray-800 truncate">{f?.name || b.name || (isQuick ? 'Làm nhanh' : '(công thức đã xoá)')}</p>
                      {isQuick && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">Nhanh</span>
                      )}
                      {b.stock_deducted && <CheckCircle size={12} className="text-green-500"/>}
                    </div>
                    <p className="text-xs text-gray-400">
                      {!isQuick && <>Serving: {b.serving} • </>}
                      {(() => { const w = fmtWeight(calcFormulaWeight(b.items || [])); return w ? <><b className="text-gray-600">{w}</b> • </> : null })()}
                      {b.cost>0?formatMoney(b.cost)+' • ':''}{new Date(b.created_at).toLocaleDateString('vi-VN')}
                    </p>
                    {b.note && <p className="text-xs text-gray-500 mt-0.5">📝 {b.note}</p>}
                    {b.result && <p className="text-xs text-amber-600 mt-0.5">💡 {b.result}</p>}
                    {!b.note && !b.result && (
                      <button onClick={() => setEditNote(b)}
                        className="text-[11px] text-purple-500 mt-0.5 active:scale-95">+ Thêm ghi chú</button>
                    )}

                    {/* Items detail */}
                    <div className="mt-1.5 space-y-0.5">
                      {(b.items||[]).map((item,idx) => {
                        const ing = ingredients.find(i => i.id===item.ingredient_id)
                        return <p key={idx} className="text-[11px] text-gray-400">• {ing?.name||'?'}: {item.quantity} {item.unit}</p>
                      })}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => setEditNote(b)} className="p-1.5 text-gray-400 hover:text-purple-600 active:scale-90" title="Ghi chú / kết quả"><StickyNote size={14}/></button>
                    {b.stock_deducted && <button onClick={() => handleUndo(b)} className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg active:scale-90" title="Hoàn tồn"><Undo2 size={14}/></button>}
                    <button onClick={() => handleDelete(b)} className="p-1.5 text-gray-400 hover:text-red-500 active:scale-90"><Trash2 size={14}/></button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}

// ============================================
// INGREDIENTS TAB - Quick edit stock
// ============================================
// Mức tồn kho: 0 = âm (sai số liệu), 1 = hết, 2 = sắp hết, 3 = đủ
function stockLevel(i) {
  const q = Number(i.stock_qty) || 0
  if (q < 0)   return 0
  if (q === 0) return 1
  const t = getAlertThreshold(i)
  return (t > 0 && q < t) ? 2 : 3
}

function IngredientsTab({ ingredients, search, setSearch, onRefresh, toast, focus = null }) {
  const [showForm, setShowForm]   = useState(false)
  const [editing, setEditing]     = useState(null)
  const [editStock, setEditStock] = useState(null) // { id, qty }
  const [selectedIng, setSelectedIng] = useState(null)
  // Mở từ lịch: vào thẳng màn chi tiết nguyên liệu (có lịch sử nhập)
  useEffect(() => {
    if (!focus) return
    const ing = ingredients.find(i => i.id === focus.id)
    if (ing) setSelectedIng(ing)
    else toast.error('Không tìm thấy nguyên liệu này — có thể đã bị xoá')
  }, [focus?.n])                                          // eslint-disable-line react-hooks/exhaustive-deps
  const [showThreshold, setShowThreshold] = useState(false)
  const [sortBy, setSortBy] = useState('urgent')   // urgent|name|most|least|negative

  const filtered = useMemo(() => {
    let list = ingredients
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(i => i.name.toLowerCase().includes(s) || i.supplier?.toLowerCase().includes(s))
    }
    const byName = (a, b) => a.name.localeCompare(b.name, 'vi')
    const qty = i => Number(i.stock_qty) || 0

    switch (sortBy) {
      case 'urgent':   // cần xử lý trước: âm → hết → sắp hết → đủ
        return [...list].sort((a, b) => stockLevel(a) - stockLevel(b) || byName(a, b))
      case 'least':    // còn ít nhất lên đầu
        return [...list].sort((a, b) => qty(a) - qty(b) || byName(a, b))
      case 'most':     // còn nhiều nhất lên đầu
        return [...list].sort((a, b) => qty(b) - qty(a) || byName(a, b))
      case 'negative': // chỉ những món tồn âm
        return list.filter(i => qty(i) < 0).sort(byName)
      default:         // theo tên
        return [...list].sort(byName)
    }
  }, [ingredients, search, sortBy])

  const alertNeg  = ingredients.filter(i => Number(i.stock_qty) < 0)
  const alertOut  = ingredients.filter(i => Number(i.stock_qty) === 0)
  const alertWarn = ingredients.filter(i => {
    const t = getAlertThreshold(i)
    return t > 0 && Number(i.stock_qty) > 0 && Number(i.stock_qty) < t
  })

  const handleDelete = async (i) => {
    if (!confirm(`Xóa "${i.name}"?`)) return
    try { await deleteIngredient(i.id); toast.success('Đã xóa'); onRefresh() } catch { toast.error('Lỗi') }
  }
  const handleSave = async (data) => {
    try {
      if (editing) { await updateIngredient(editing.id, data); toast.success('Đã cập nhật') }
      else         { await createIngredient(data);             toast.success('Đã thêm') }
      setShowForm(false); setEditing(null); onRefresh()
    } catch (err) { toast.error('Lỗi: ' + err.message) }
  }
  const handleQuickStock = async (id) => {
    if (editStock?.id !== id) return
    try { await updateStock(id, Number(editStock.qty) || 0); toast.success('Đã cập nhật tồn'); setEditStock(null); onRefresh() }
    catch { toast.error('Lỗi') }
  }

  // Khi chọn NL → hiện detail panel (giữ nguyên search/scroll)
  if (selectedIng) {
    return (
      <IngredientDetailPanel
        ing={selectedIng}
        onBack={() => { setSelectedIng(null); onRefresh() }}
        onEdit={i => { setSelectedIng(null); setEditing(i); setShowForm(true) }}
        toast={toast}
      />
    )
  }

  return (
    <>
      <SearchBar value={search} onChange={setSearch} placeholder="Tìm nguyên liệu..." />

      {/* Sắp xếp + cài ngưỡng */}
      <div className="flex items-center gap-2 mb-2">
        <select value={sortBy} onChange={e => setSortBy(e.target.value)}
          className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white text-gray-700">
          <option value="urgent">Cần xử lý trước</option>
          <option value="least">Còn ít nhất</option>
          <option value="most">Còn nhiều nhất</option>
          <option value="name">Theo tên A → Z</option>
          <option value="negative">Chỉ món tồn âm{alertNeg.length > 0 ? ` (${alertNeg.length})` : ''}</option>
        </select>
        <button onClick={() => setShowThreshold(true)}
          className="px-2.5 py-2 rounded-xl border border-gray-200 text-gray-400 active:scale-95"
          title="Cài ngưỡng cảnh báo">
          <Settings size={14} />
        </button>
      </div>

      {/* Bấm vào để lọc nhanh */}
      <div className="flex gap-1.5 mb-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {alertNeg.length > 0 && (
          <button onClick={() => setSortBy(sortBy === 'negative' ? 'urgent' : 'negative')}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap flex-shrink-0
              border active:scale-95 transition-colors
              ${sortBy === 'negative'
                ? 'bg-red-600 text-white border-red-600'
                : 'bg-red-100 text-red-700 border-red-200'}`}>
            ⚠ {alertNeg.length} âm{sortBy === 'negative' ? ' ✕' : ''}
          </button>
        )}
        {alertOut.length > 0 && (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap flex-shrink-0
            bg-red-50 text-red-600 border border-red-200">
            {alertOut.length} hết
          </span>
        )}
        {alertWarn.length > 0 && (
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap flex-shrink-0
            bg-amber-50 text-amber-700 border border-amber-200">
            {alertWarn.length} sắp hết
          </span>
        )}
        <span className="px-2.5 py-1 rounded-full text-[11px] whitespace-nowrap flex-shrink-0
          bg-gray-50 text-gray-500 border border-gray-200">
          {filtered.length}/{ingredients.length} món
        </span>
      </div>

      {/* Alert banner — chỉ hiện khi có vấn đề */}
      {(alertNeg.length > 0 || alertOut.length > 0 || alertWarn.length > 0) && (
        <div className={`mb-3 px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm
          ${(alertNeg.length > 0 || alertOut.length > 0) ? 'bg-red-50 border border-red-200' : 'bg-amber-50 border border-amber-200'}`}>
          <span>{(alertNeg.length > 0 || alertOut.length > 0) ? '🔴' : '🟡'}</span>
          <span className={(alertNeg.length > 0 || alertOut.length > 0) ? 'text-red-700' : 'text-amber-700'}>
            {alertNeg.length > 0 && <><b>{alertNeg.length} NL tồn ÂM — cần kiểm lại</b>{(alertOut.length > 0 || alertWarn.length > 0) && ' · '}</>}
            {alertOut.length > 0 && <><b>{alertOut.length} NL hết hàng</b>{alertWarn.length > 0 && ' · '}</>}
            {alertWarn.length > 0 && <span>{alertWarn.length} NL sắp hết</span>}
          </span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-8 text-center">
          {sortBy === 'negative' ? (
            <>
              <div className="text-4xl mb-2">✅</div>
              <p className="text-gray-600 text-sm font-medium">Không có nguyên liệu nào tồn âm</p>
              <p className="text-gray-400 text-xs mt-1">Số liệu đang khớp</p>
              <button onClick={() => setSortBy('urgent')}
                className="mt-3 text-purple-600 font-medium text-sm">Xem tất cả</button>
            </>
          ) : search ? (
            <>
              <div className="text-4xl mb-2">🔍</div>
              <p className="text-gray-500 text-sm">Không tìm thấy "{search}"</p>
              <button onClick={() => setSearch('')}
                className="mt-3 text-purple-600 font-medium text-sm">Xoá tìm kiếm</button>
            </>
          ) : (
            <>
              <div className="text-4xl mb-2">📦</div>
              <p className="text-gray-500 text-sm">Chưa có nguyên liệu</p>
              <button onClick={() => { setEditing(null); setShowForm(true) }}
                className="mt-3 text-purple-600 font-medium text-sm">+ Thêm</button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(i => {
            const stockNum  = Number(i.stock_qty)
            const threshold = getAlertThreshold(i)
            const level     = stockNum <  0 ? 'neg'
                            : stockNum === 0 ? 'out'
                            : (threshold > 0 && stockNum < threshold) ? 'warn' : 'ok'
            return (
              <div key={i.id} className="bg-white rounded-xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  {/* Dot trạng thái */}
                  <span className={`w-2 h-2 rounded-full flex-shrink-0
                    ${level === 'neg'  ? 'bg-red-600 animate-pulse'
                    : level === 'out'  ? 'bg-red-500'
                    : level === 'warn' ? 'bg-amber-400' : 'bg-green-400'}`} />

                  {/* Tên — click để vào detail */}
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setSelectedIng(i)}>
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {i.name}
                      {level === 'neg' && (
                        <span className="ml-1.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 align-middle">
                          TỒN ÂM
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-400">
                      {i.price_per_unit > 0 && <span>{formatMoney(i.price_per_unit)}/{i.unit}</span>}
                      {i.supplier && <span className="ml-2">• {i.supplier}</span>}
                    </p>
                  </div>

                  {/* Quick edit tồn kho */}
                  <div className="flex items-center gap-1">
                    {editStock?.id === i.id ? (
                      <>
                        <input type="number" inputMode="decimal" value={editStock.qty}
                          onChange={e => setEditStock({ ...editStock, qty: e.target.value })}
                          className="w-20 px-2 py-1.5 border border-purple-300 rounded-lg text-xs text-center" autoFocus
                          onKeyDown={e => { if (e.key === 'Enter') handleQuickStock(i.id); if (e.key === 'Escape') setEditStock(null) }} />
                        <span className="text-xs text-gray-400">{i.unit}</span>
                        <button onClick={() => handleQuickStock(i.id)} className="p-1 text-green-500 active:scale-90"><CheckCircle size={16} /></button>
                        <button onClick={() => setEditStock(null)} className="p-1 text-gray-400 active:scale-90"><X size={14} /></button>
                      </>
                    ) : (
                      <button onClick={() => setEditStock({ id: i.id, qty: String(i.stock_qty || 0) })}
                        className={`px-2 py-1 rounded-lg text-xs font-bold
                          ${level === 'out'  ? 'bg-red-50 text-red-600 border border-red-200'
                          : level === 'warn' ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                             : 'bg-emerald-50 text-emerald-700 border border-emerald-200'}`}>
                        {formatStock(i.stock_qty, i.unit)} {i.unit}
                      </button>
                    )}
                  </div>

                  {/* Nút Nhập NL */}
                  <button onClick={() => setSelectedIng(i)}
                    className="flex items-center gap-0.5 px-2 py-1 bg-purple-50 text-purple-600 border border-purple-200 rounded-lg text-xs font-medium active:scale-90">
                    <Plus size={11} /> Nhập
                  </button>

                  <button onClick={() => { setEditing(i); setShowForm(true) }} className="p-1.5 text-gray-400 hover:text-purple-500 active:scale-90"><Edit2 size={15} /></button>
                  <button onClick={() => handleDelete(i)} className="p-1.5 text-gray-400 hover:text-red-500 active:scale-90"><Trash2 size={15} /></button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <button onClick={() => { setEditing(null); setShowForm(true) }}
        className="fixed right-4 w-12 h-12 bg-purple-500 text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 z-40"
        style={{ bottom: 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' }}>
        <Plus size={24} />
      </button>

      <IngredientForm isOpen={showForm} onClose={() => { setShowForm(false); setEditing(null) }}
        ingredient={editing} ingredients={ingredients} onSave={handleSave} />
      <ThresholdManager isOpen={showThreshold} onClose={() => setShowThreshold(false)}
        ingredients={ingredients} onSaved={onRefresh} toast={toast} />
    </>
  )
}

// INGREDIENT FORM
// ============================================
function IngredientForm({ isOpen, onClose, ingredient, ingredients, onSave }) {
  const [form, setForm] = useState({ name:'', unit:'g', price_per_unit:'', supplier:'', supplier_contact:'', stock_qty:'', alert_threshold:'', note:'' })
  const [saving, setSaving] = useState(false)
  const [dupError, setDupError] = useState('')

  useEffect(() => {
    if(isOpen) {
      setDupError('')
      if(ingredient) setForm({ name:ingredient.name, unit:ingredient.unit, price_per_unit:String(ingredient.price_per_unit||''),
        supplier:ingredient.supplier||'', supplier_contact:ingredient.supplier_contact||'', stock_qty:String(ingredient.stock_qty||''), alert_threshold:ingredient.alert_threshold!=null?String(ingredient.alert_threshold):'', note:ingredient.note||'' })
      else setForm({ name:'', unit:'g', price_per_unit:'', supplier:'', supplier_contact:'', stock_qty:'', alert_threshold:'', note:'' })
    }
  }, [isOpen, ingredient])

  const handleUnitChange = (newUnit) => {
    const oldUnit = form.unit
    if (oldUnit === newUnit) { setForm({...form, unit:newUnit}); return }
    const conv = convertUnit(1, oldUnit, newUnit)
    if (conv !== null) {
      // Convert: price is per-unit so invert, stock is quantity so normal
      const oldPrice = Number(form.price_per_unit) || 0
      const oldStock = Number(form.stock_qty) || 0
      const newPrice = oldPrice > 0 ? Math.round(oldPrice / conv * 10000) / 10000 : 0
      const newStock = oldStock > 0 ? Math.round(oldStock * conv * 10000) / 10000 : 0
      setForm({...form, unit:newUnit, price_per_unit: newPrice ? String(newPrice) : '', stock_qty: newStock ? String(newStock) : ''})
    } else {
      setForm({...form, unit:newUnit})
    }
  }

  const handleSubmit = async () => {
    if(!form.name.trim()) return
    // Check duplicate name (exclude self when editing)
    const dup = (ingredients||[]).find(i => i.name.trim().toLowerCase()===form.name.trim().toLowerCase() && (!ingredient || i.id!==ingredient.id))
    if (dup) { setDupError(`"${dup.name}" đã tồn tại`); return }
    setSaving(true); setDupError('')
    await onSave({ name:form.name.trim(), unit:form.unit, price_per_unit:Number(form.price_per_unit)||0,
      supplier:form.supplier, supplier_contact:form.supplier_contact, stock_qty:Number(form.stock_qty)||0, alert_threshold:form.alert_threshold!==''?Number(form.alert_threshold):null, note:form.note })
    setSaving(false)
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={ingredient?'Sửa nguyên liệu':'📦 Thêm nguyên liệu'}>
      <div className="space-y-3 p-5">
        <div><label className="text-xs text-gray-500 mb-1 block">Tên *</label>
          <input type="text" value={form.name} onChange={e => { setForm({...form,name:e.target.value}); setDupError('') }} placeholder="Ví dụ: Vitamin C" autoFocus className={`w-full px-4 py-3 border rounded-xl text-sm ${dupError?'border-red-400':'border-gray-200'}`}/>
          {dupError && <p className="text-xs text-red-500 mt-1">⚠️ {dupError}</p>}</div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="text-xs text-gray-500 mb-1 block">Đơn vị</label>
            <select value={form.unit} onChange={e => handleUnitChange(e.target.value)} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm bg-white">
              {ALL_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select></div>
          <div><label className="text-xs text-gray-500 mb-1 block">Giá/đơn vị (đ)</label>
            <input type="number" inputMode="numeric" value={form.price_per_unit} onChange={e => setForm({...form,price_per_unit:e.target.value})} placeholder="0" className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Ngưỡng cảnh báo ({form.unit}) — mặc định: {String(UNIT_THRESHOLDS[form.unit] ?? 0)}</label>
          <input type="number" inputMode="decimal" value={form.alert_threshold} onChange={e => setForm({...form,alert_threshold:e.target.value})} placeholder={String(UNIT_THRESHOLDS[form.unit] ?? 0)} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="text-xs text-gray-500 mb-1 block">Nhà cung cấp</label><input type="text" value={form.supplier} onChange={e => setForm({...form,supplier:e.target.value})} placeholder="Tên NCC" className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
          <div><label className="text-xs text-gray-500 mb-1 block">SĐT</label><input type="text" value={form.supplier_contact} onChange={e => setForm({...form,supplier_contact:e.target.value})} placeholder="SĐT" className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Tồn kho</label>
          <input type="number" inputMode="decimal" value={form.stock_qty} onChange={e => setForm({...form,stock_qty:e.target.value})} placeholder="0" className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú</label>
          <input type="text" value={form.note} onChange={e => setForm({...form,note:e.target.value})} placeholder="Ghi chú..." className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSubmit} disabled={saving||!form.name.trim()} className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">{saving?'...':(ingredient?'Cập nhật':'Thêm')}</button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================

// ============================================
// INGREDIENT DETAIL PANEL
// ============================================
function IngredientDetailPanel({ ing, onBack, onEdit, toast }) {
  const [ingData, setIngData]               = useState(ing)
  const [imports, setImports]               = useState([])
  const [exports, setExports]               = useState([])
  const [loading, setLoading]               = useState(true)
  const [showImportForm, setShowImportForm] = useState(false)
  const [showExportForm, setShowExportForm] = useState(false)
  const [detailTab, setDetailTab]           = useState('history')
  const [histFilter, setHistFilter]         = useState('all')

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [fresh, imps, exps] = await Promise.all([
        getIngredient(ing.id), getImports(ing.id), getExports(ing.id)
      ])
      setIngData(fresh); setImports(imps); setExports(exps)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [ing.id])

  useEffect(() => { refresh() }, [refresh])

  const pending    = imports.filter(i => !i.arrived_date)
  const pendingQty = pending.reduce((s, i) => s + Number(i.qty), 0)

  const history = useMemo(() => {
    const imps = imports.map(i => ({ ...i, _type: 'import' }))
    const exps = exports.map(e => ({ ...e, _type: 'export' }))
    const all  = [...imps, ...exps].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    if (histFilter === 'all') return all
    return all.filter(h => h._type === histFilter)
  }, [imports, exports, histFilter])

  const stockNum  = Number(ingData.stock_qty)
  const threshold = getAlertThreshold(ingData)
  const level     = stockNum <= 0 ? 'out' : (threshold > 0 && stockNum < threshold) ? 'warn' : 'ok'

  const handleMarkArrived = async (imp) => {
    try { await markImportArrived(imp.id, ing.id, imp.qty, imp.unit); toast.success('Đã nhận hàng — tồn kho đã cộng'); refresh() }
    catch (err) { toast.error('Lỗi: ' + err.message) }
  }
  const handleDeleteImport = async (imp) => {
    if (!confirm('Xóa lô nhập này?')) return
    try { await deleteImport(imp.id); toast.success('Đã xóa'); refresh() }
    catch { toast.error('Lỗi') }
  }
  const handleDeleteExport = async (exp) => {
    if (!confirm('Xóa lần xuất này? Tồn kho sẽ không được hoàn lại tự động.')) return
    try { await deleteExport(exp.id); toast.success('Đã xóa'); refresh() }
    catch { toast.error('Lỗi') }
  }
  const handleSaveImport = async (data) => {
    try {
      await createImport({ ...data, ingredient_id: ing.id })
      if (data.arrived_date) {
        const converted = convertUnit(data.qty, data.unit, ingData.unit) ?? data.qty
        await updateStock(ing.id, (Number(ingData.stock_qty) || 0) + converted)
        toast.success('Đã nhập kho — tồn kho đã cộng')
      } else { toast.success('Đã ghi đơn đặt hàng') }
      setShowImportForm(false); refresh()
    } catch (err) { toast.error('Lỗi: ' + err.message) }
  }
  const handleSaveExport = async (data) => {
    try {
      await createExport({ ...data, ingredient_id: ing.id })
      toast.success('Đã xuất kho')
      setShowExportForm(false); refresh()
    } catch (err) { toast.error('Lỗi: ' + err.message) }
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-400 hover:text-purple-500 active:scale-90">
          <ChevronLeft size={20} />
        </button>
        <h3 className="flex-1 text-base font-semibold text-gray-800 truncate">{ingData.name}</h3>
        <button onClick={() => setShowExportForm(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-xl text-xs font-medium active:scale-90">
          <Minus size={12} /> Xuất
        </button>
        <button onClick={() => setShowImportForm(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 bg-purple-500 text-white rounded-xl text-xs font-medium active:scale-90">
          <Plus size={12} /> Nhập
        </button>
        <button onClick={() => onEdit(ingData)} className="p-2 text-gray-400 hover:text-purple-500 active:scale-90">
          <Edit2 size={16} />
        </button>
      </div>

      <div className="bg-white rounded-xl px-4 py-3 mb-3 shadow-sm space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-xs text-gray-500">Tồn kho</span>
          <span className={`text-sm font-bold ${level==='out'?'text-red-600':level==='warn'?'text-amber-600':'text-green-600'}`}>
            {formatStock(ingData.stock_qty, ingData.unit)} {ingData.unit}
            {level === 'out' && ' 🔴'}{level === 'warn' && ' 🟡'}
          </span>
        </div>
        {threshold > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-500">Ngưỡng cảnh báo</span>
            <span className="text-xs text-gray-600">{threshold} {ingData.unit}</span>
          </div>
        )}
        {pendingQty > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-500">Đang trên đường về</span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">+{pendingQty} {ingData.unit}</span>
          </div>
        )}
        {ingData.price_per_unit > 0 && (
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-500">Giá mặc định</span>
            <span className="text-sm text-gray-700">{formatMoney(ingData.price_per_unit)}/{ingData.unit}</span>
          </div>
        )}
        {ingData.supplier && (
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-500">Nhà cung cấp</span>
            <span className="text-sm text-gray-700">{ingData.supplier}</span>
          </div>
        )}
      </div>

      <div className="flex bg-gray-100 rounded-xl p-1 mb-3 gap-1">
        {[['history','Lịch sử'],['note','Ghi chú']].map(([id,label]) => (
          <button key={id} onClick={() => setDetailTab(id)}
            className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors
              ${detailTab===id?'bg-white text-purple-600 shadow-sm':'text-gray-500'}`}>
            {label}
          </button>
        ))}
      </div>

      {detailTab === 'history' && (
        <>
          <div className="flex gap-1.5 mb-3">
            {[['all','Tất cả'],['import','Nhập'],['export','Xuất']].map(([f,label]) => (
              <button key={f} onClick={() => setHistFilter(f)}
                className={`text-xs px-3 py-1 rounded-full border transition-colors
                  ${histFilter===f?'bg-purple-500 text-white border-purple-500':'border-gray-200 text-gray-500 bg-white'}`}>
                {label}
              </button>
            ))}
          </div>
          {loading
            ? <div className="text-center py-8 text-gray-400 text-sm">Đang tải...</div>
            : history.length === 0
              ? <div className="bg-white rounded-xl p-6 text-center text-gray-400 text-sm">Chưa có lịch sử</div>
              : (
                <div className="space-y-2">
                  {history.map(h => h._type === 'import'
                    ? <ImportRow key={'i'+h.id} imp={h} ingUnit={ingData.unit}
                        onMarkArrived={handleMarkArrived} onDelete={handleDeleteImport} />
                    : <ExportRow key={'e'+h.id} exp={h} onDelete={handleDeleteExport} />
                  )}
                </div>
              )
          }
        </>
      )}

      {detailTab === 'note' && (
        <div className="bg-white rounded-xl px-4 py-3 min-h-[80px] text-sm text-gray-700">
          {ingData.note || <span className="text-gray-400">Chưa có ghi chú</span>}
        </div>
      )}

      <ImportForm isOpen={showImportForm} onClose={() => setShowImportForm(false)}
        ing={ingData} onSave={handleSaveImport} />
      <ExportForm isOpen={showExportForm} onClose={() => setShowExportForm(false)}
        ing={ingData} onSave={handleSaveExport} />
    </div>
  )
}

// ============================================
// IMPORT ROW
// ============================================
function ImportRow({ imp, ingUnit, onMarkArrived, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const isPending = !imp.arrived_date
  const leadDays  = (imp.arrived_date && imp.order_date)
    ? Math.round((new Date(imp.arrived_date) - new Date(imp.order_date)) / 86400000) : null
  const fmtDate = d => { if(!d) return ''; const [y,m,day]=d.split('-'); return `${day}/${m}/${y.slice(2)}` }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 flex items-center gap-3 cursor-pointer" onClick={() => setExpanded(v => !v)}>
        <div className="w-7 h-7 rounded-full bg-green-50 flex items-center justify-center flex-shrink-0">
          <Plus size={13} className="text-green-600" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800">+{imp.qty} {imp.unit}</p>
          <p className="text-xs text-gray-400">
            Đặt {fmtDate(imp.order_date)}
            {imp.arrived_date && ` · Về ${fmtDate(imp.arrived_date)}`}
            {leadDays != null && <span className="ml-1">({leadDays} ngày)</span>}
          </p>
        </div>
        {imp.price_per_unit && <span className="text-xs text-gray-500 flex-shrink-0">{formatMoney(imp.price_per_unit)}/{imp.unit}</span>}
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0
          ${isPending?'bg-amber-50 text-amber-700':'bg-green-50 text-green-700'}`}>
          {isPending?'Đang về':'Đã về'}
        </span>
        <ChevronDown size={14} className={`text-gray-400 flex-shrink-0 transition-transform ${expanded?'rotate-180':''}`} />
      </div>
      {expanded && (
        <div className="px-4 pb-3 pt-2 border-t border-gray-100 space-y-2">
          {imp.note && <p className="text-xs text-gray-500">{imp.note}</p>}
          {imp.price_per_unit && (
            <p className="text-xs text-gray-500">
              Giá lô: <b className="text-gray-700">{formatMoney(imp.price_per_unit)}/{imp.unit}</b>
              {' · '}Tổng: <b className="text-gray-700">{moneyFull(imp.price_per_unit * imp.qty)}</b>
            </p>
          )}
          <div className="flex gap-2 pt-1">
            {isPending && onMarkArrived && (
              <button onClick={() => onMarkArrived(imp)}
                className="flex-1 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg text-xs font-medium active:scale-98 flex items-center justify-center gap-1">
                <CheckCircle size={13} /> Đánh dấu đã về
              </button>
            )}
            <button onClick={() => onDelete(imp)} className="px-3 py-2 text-gray-400 hover:text-red-500 active:scale-90"><Trash2 size={14} /></button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================
// EXPORT ROW
// ============================================
function ExportRow({ exp, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const REASON_LABEL = { retail:'Bán lẻ', waste:'Hao hụt', gift:'Cho tặng', other:'Khác' }
  const fmtDate = d => { if(!d) return ''; const [y,m,day]=d.split('-'); return `${day}/${m}/${y.slice(2)}` }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-4 py-3 flex items-center gap-3 cursor-pointer" onClick={() => setExpanded(v => !v)}>
        <div className="w-7 h-7 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
          <Minus size={13} className="text-red-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800">−{exp.qty} {exp.unit}</p>
          <p className="text-xs text-gray-400">{fmtDate(exp.exported_at)} · {REASON_LABEL[exp.reason]||exp.reason}</p>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-600 flex-shrink-0">Xuất</span>
        <ChevronDown size={14} className={`text-gray-400 flex-shrink-0 transition-transform ${expanded?'rotate-180':''}`} />
      </div>
      {expanded && (
        <div className="px-4 pb-3 pt-2 border-t border-gray-100 space-y-2">
          {exp.note && <p className="text-xs text-gray-500">{exp.note}</p>}
          <div className="flex gap-2 pt-1">
            <button onClick={() => onDelete(exp)} className="px-3 py-2 text-gray-400 hover:text-red-500 active:scale-90"><Trash2 size={14} /></button>
          </div>
        </div>
      )}
    </div>
  )
}

// ============================================
// IMPORT FORM
// ============================================
function ImportForm({ isOpen, onClose, ing, onSave }) {
  const [mode, setMode]     = useState('order')
  const [form, setForm]     = useState({ qty:'', unit:'g', price_per_unit:'', order_date:'', note:'' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setMode('order')
      setForm({ qty:'', unit:ing?.unit||'g', price_per_unit:'', order_date:getLocalDateString(), note:'' })
    }
  }, [isOpen, ing])

  const handleSubmit = async () => {
    if (!form.qty) return
    setSaving(true)
    try {
      await onSave({
        qty:           Number(form.qty),
        unit:          form.unit,
        price_per_unit: form.price_per_unit ? Number(form.price_per_unit) : null,
        order_date:    form.order_date,
        arrived_date:  mode === 'arrived' ? getLocalDateString() : null,
        note:          form.note.trim() || null,
      })
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="📦 Nhập nguyên liệu">
      <div className="space-y-3 p-5">
        <div className="flex bg-gray-100 rounded-xl p-1 gap-1">
          {[['order','Đặt hàng (chưa về)'],['arrived','Nhập kho (đã về)']].map(([m,label]) => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 py-2 text-xs font-medium rounded-lg transition-colors
                ${mode===m?'bg-white text-purple-600 shadow-sm':'text-gray-500'}`}>{label}</button>
          ))}
        </div>
        <p className="text-xs text-gray-400">
          {mode==='order'?'Chưa cộng vào tồn kho. Bấm "đã về" khi hàng đến.':'Cộng ngay vào tồn kho sau khi lưu.'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="text-xs text-gray-500 mb-1 block">Số lượng *</label>
            <input type="number" inputMode="decimal" placeholder="500" autoFocus value={form.qty}
              onChange={e => setForm({...form,qty:e.target.value})} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
          <div><label className="text-xs text-gray-500 mb-1 block">Đơn vị</label>
            <select value={form.unit} onChange={e => setForm({...form,unit:e.target.value})}
              className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm bg-white">
              {ALL_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select></div>
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Giá lô này (đ/{form.unit}) — tùy chọn</label>
          <input type="number" inputMode="numeric" placeholder="Để trống = dùng giá mặc định"
            value={form.price_per_unit} onChange={e => setForm({...form,price_per_unit:e.target.value})}
            className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Ngày đặt hàng</label>
          <input type="date" value={form.order_date} onChange={e => setForm({...form,order_date:e.target.value})}
            className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú</label>
          <textarea placeholder="Nhà cung cấp, chất lượng, ship chung đơn..." rows={2}
            value={form.note} onChange={e => setForm({...form,note:e.target.value})}
            className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSubmit} disabled={saving||!form.qty}
            className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">
            {saving?'...':mode==='arrived'?'Nhập kho':'Lưu đơn'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// EXPORT FORM
// ============================================
const EXPORT_REASONS = [
  { key:'retail', label:'Bán lẻ' },
  { key:'waste',  label:'Hao hụt' },
  { key:'gift',   label:'Cho tặng' },
  { key:'other',  label:'Khác' },
]

function ExportForm({ isOpen, onClose, ing, onSave }) {
  const [form, setForm]     = useState({ qty:'', unit:'g', reason:'retail', note:'' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen) setForm({ qty:'', unit:ing?.unit||'g', reason:'retail', note:'' })
  }, [isOpen, ing])

  const previewStock = (form.qty && ing)
    ? (Number(ing.stock_qty)||0) - (convertUnit(Number(form.qty), form.unit, ing.unit) ?? Number(form.qty))
    : null

  const handleSubmit = async () => {
    if (!form.qty) return
    setSaving(true)
    try {
      await onSave({
        qty:         Number(form.qty),
        unit:        form.unit,
        reason:      form.reason,
        note:        form.note.trim() || null,
        exported_at: getLocalDateString(),
      })
    } finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="📤 Xuất nguyên liệu">
      <div className="space-y-3 p-5">
        <div><label className="text-xs text-gray-500 mb-2 block">Lý do xuất</label>
          <div className="grid grid-cols-2 gap-2">
            {EXPORT_REASONS.map(r => (
              <button key={r.key} onClick={() => setForm({...form,reason:r.key})}
                className={`py-2 text-xs rounded-xl border transition-colors
                  ${form.reason===r.key?'bg-purple-50 text-purple-600 border-purple-300 font-medium':'border-gray-200 text-gray-500'}`}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className="text-xs text-gray-500 mb-1 block">Số lượng *</label>
            <input type="number" inputMode="decimal" placeholder="50" autoFocus value={form.qty}
              onChange={e => setForm({...form,qty:e.target.value})} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
          <div><label className="text-xs text-gray-500 mb-1 block">Đơn vị</label>
            <select value={form.unit} onChange={e => setForm({...form,unit:e.target.value})}
              className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm bg-white">
              {ALL_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select></div>
        </div>
        {previewStock !== null && (
          <p className="text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
            Tồn hiện tại: <b className="text-gray-700">{formatStock(ing.stock_qty, ing.unit)} {ing.unit}</b>
            {' → '}sau xuất: <b className={previewStock < 0 ? 'text-red-600' : 'text-gray-700'}>
              {formatStock(previewStock, ing.unit)} {ing.unit}
            </b>
            {previewStock < 0 && <span className="text-red-500 ml-1">⚠ âm tồn</span>}
          </p>
        )}
        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú — tùy chọn</label>
          <input type="text" placeholder="Khách lẻ, lý do..." value={form.note}
            onChange={e => setForm({...form,note:e.target.value})}
            className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSubmit} disabled={saving||!form.qty}
            className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">
            {saving?'...':'Xuất kho'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// THRESHOLD MANAGER
// ============================================
function ThresholdManager({ isOpen, onClose, ingredients, onSaved, toast }) {
  const [search, setSearch]   = useState('')
  const [values, setValues]   = useState({})
  const [saving, setSaving]   = useState(false)

  useEffect(() => {
    if (isOpen) {
      setSearch('')
      const init = {}
      ingredients.forEach(i => { init[i.id] = i.alert_threshold != null ? String(i.alert_threshold) : '' })
      setValues(init)
    }
  }, [isOpen, ingredients])

  const filtered = useMemo(() => {
    if (!search) return ingredients
    return ingredients.filter(i => i.name.toLowerCase().includes(search.toLowerCase()))
  }, [ingredients, search])

  const applyDefaults = () => {
    const next = { ...values }
    ingredients.forEach(i => { next[i.id] = String(UNIT_THRESHOLDS[i.unit] ?? 0) })
    setValues(next)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updates = ingredients
        .filter(i => {
          const v = values[i.id]
          const current = i.alert_threshold != null ? String(i.alert_threshold) : ''
          return v !== current
        })
        .map(i => ({ id: i.id, alert_threshold: values[i.id] !== '' ? Number(values[i.id]) : null }))
      await updateThresholds(updates)
      toast.success(`Đã lưu ngưỡng cho ${updates.length} nguyên liệu`)
      onSaved(); onClose()
    } catch (err) { toast.error('Lỗi: ' + err.message) }
    finally { setSaving(false) }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="⚙️ Cài đặt ngưỡng cảnh báo">
      <div className="p-5 space-y-3">
        <button onClick={applyDefaults}
          className="w-full py-2.5 bg-purple-50 text-purple-600 border border-purple-200 rounded-xl text-sm font-medium active:scale-98">
          Áp dụng mặc định cho tất cả (g→500 · kg→0.5 · ml→500 · lít→0.5)
        </button>
        <input type="text" placeholder="Tìm nguyên liệu..." value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm"/>
        <div className="max-h-64 overflow-y-auto space-y-1 -mx-1 px-1">
          {filtered.map(i => (
            <div key={i.id} className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0">
              <span className="flex-1 text-sm text-gray-700 truncate">{i.name}</span>
              <input type="number" inputMode="decimal"
                placeholder={String(UNIT_THRESHOLDS[i.unit] ?? 0)}
                value={values[i.id] ?? ''}
                onChange={e => setValues({...values,[i.id]:e.target.value})}
                className="w-20 px-2 py-1.5 border border-gray-200 rounded-lg text-xs text-center"/>
              <span className="text-xs text-gray-400 w-8">{i.unit}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">
            {saving?'...':'Lưu tất cả'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

// NOTES TAB - v2: Note + Experiment + Discovery
// ============================================
// ============================================
// GHI CHÚ CHO LÔ SẢN XUẤT
// ============================================
function BatchNoteModal({ batch, onClose, onSaved, toast }) {
  const [note,   setNote]   = useState('')
  const [result, setResult] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!batch) return
    setNote(batch.note || '')
    setResult(batch.result || '')
  }, [batch])

  if (!batch) return null

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateBatch(batch.id, { note: note.trim(), result: result.trim() })
      toast.success('✓ Đã lưu ghi chú')
      onSaved()
    } catch (err) { toast.error('✕ Không lưu được: ' + (err.message || 'lỗi không rõ')) }
    finally { setSaving(false) }
  }

  const when = new Date(batch.created_at).toLocaleDateString('vi-VN')
  return (
    <Modal isOpen={!!batch} onClose={onClose} title="Ghi chú cho lô">
      <div className="space-y-3 p-5">
        <p className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg">
          Lô ngày <b>{when}</b>{batch.cost > 0 ? ` · ${formatMoney(batch.cost)}` : ''}
        </p>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Ghi chú</label>
          <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
            placeholder="Ví dụ: giảm glycerin 10%, thêm 205g mật..."
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm resize-none"/>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Kết quả / Đánh giá</label>
          <textarea value={result} onChange={e => setResult(e.target.value)} rows={3}
            placeholder="Ví dụ: hơi nhoét vì nhiều mật, lần sau bớt 30g..."
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm resize-none"/>
        </div>
        <div className="sticky bottom-0 -mx-5 px-5 pt-3 pb-3 bg-white border-t border-gray-100 flex gap-2"
          style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSave} disabled={saving}
            className="flex-1 py-3 bg-purple-600 text-white rounded-xl font-bold text-sm disabled:opacity-50">
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

function NotesTab({ notes, formulas, search, setSearch, onRefresh, toast }) {
  const [showForm, setShowForm] = useState(null) // 'note'|'experiment'
  const [editing, setEditing] = useState(null)
  const [noteFilter, setNoteFilter] = useState('all') // all|note|experiment|discovery
  const [expandedId, setExpandedId] = useState(null)
  const [addingDiscovery, setAddingDiscovery] = useState(null)
  const [discoveryText, setDiscoveryText] = useState('')

  // All discoveries aggregated
  const allDiscoveries = useMemo(() => {
    const ds = []
    notes.forEach(n => {
      (n.discoveries||[]).forEach(d => {
        ds.push({ ...d, sourceId:n.id, sourceTitle:n.title, sourceType:n.type, sourceFormula:n.formula_id ? formulas.find(f=>f.id===n.formula_id)?.name : null })
      })
    })
    return ds.sort((a,b) => new Date(b.created_at)-new Date(a.created_at))
  }, [notes, formulas])

  const filtered = useMemo(() => {
    let list = notes
    if (noteFilter==='note') list = list.filter(n => n.type==='note')
    else if (noteFilter==='personal') list = list.filter(n => n.type==='personal')
    else if (noteFilter==='experiment') list = list.filter(n => n.type==='experiment')
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(n => n.title.toLowerCase().includes(s)||n.content?.toLowerCase().includes(s)||n.changes?.toLowerCase().includes(s)||n.observation?.toLowerCase().includes(s)||(n.discoveries||[]).some(d => d.text?.toLowerCase().includes(s)))
    }
    return list
  }, [notes, noteFilter, search])

  const counts = useMemo(() => ({
    all:notes.length, note:notes.filter(n=>n.type==='note').length,
    personal:notes.filter(n=>n.type==='personal').length,
    experiment:notes.filter(n=>n.type==='experiment').length, discovery:allDiscoveries.length
  }), [notes, allDiscoveries])

  const handleDelete = async (n) => { if(!confirm(`Xóa "${n.title}"?`)) return; try { await deleteLabNote(n.id); toast.success('Đã xóa'); onRefresh() } catch { toast.error('Lỗi') } }
  const handlePin = async (n) => { try { await togglePinNote(n.id, n.is_pinned); onRefresh() } catch { toast.error('Lỗi') } }

  const handleSaveNote = async (data) => {
    try {
      if (editing) { await updateLabNote(editing.id, data); toast.success('Đã cập nhật') }
      else { await createLabNote(data); toast.success('Đã thêm') }
      setShowForm(null); setEditing(null); onRefresh()
    } catch(err) { toast.error('Lỗi: '+err.message) }
  }

  const handleAddDiscovery = async (noteId) => {
    if (!discoveryText.trim()) return
    const n = notes.find(x => x.id===noteId)
    if (!n) return
    const newD = { id:'d_'+Date.now(), text:discoveryText.trim(), created_at:new Date().toISOString() }
    try {
      await updateLabNote(noteId, { discoveries:[...(n.discoveries||[]), newD] })
      toast.success('💡 Đã thêm phát hiện'); setAddingDiscovery(null); setDiscoveryText(''); onRefresh()
    } catch(err) { toast.error('Lỗi: '+err.message) }
  }

  const handleRemoveDiscovery = async (noteId, dId) => {
    if (!confirm('Xóa phát hiện này?')) return
    const n = notes.find(x => x.id===noteId)
    if (!n) return
    try {
      await updateLabNote(noteId, { discoveries:(n.discoveries||[]).filter(d => d.id!==dId) })
      toast.success('Đã xóa'); onRefresh()
    } catch { toast.error('Lỗi') }
  }

  const ratingCfg = { good:{icon:'⭐',label:'Tốt',cls:'bg-green-50 text-green-600 border-green-200'}, fair:{icon:'😐',label:'Tạm',cls:'bg-amber-50 text-amber-600 border-amber-200'}, bad:{icon:'❌',label:'Kém',cls:'bg-red-50 text-red-500 border-red-200'} }

  const noteFilters = [
    { id:'all', label:'Tất cả', icon:'📋' }, { id:'note', label:'Ghi chú', icon:'📝' },
    { id:'personal', label:'Cá nhân', icon:'👤' },
    { id:'experiment', label:'Thí nghiệm', icon:'🔬' }, { id:'discovery', label:'Phát hiện', icon:'💡' }
  ]

  return (
    <>
      {/* Sub-filter tabs */}
      <div className="flex gap-1 mb-3">
        {noteFilters.map(f => (
          <button key={f.id} onClick={() => { setNoteFilter(f.id); setExpandedId(null); setSearch('') }}
            className={`flex-1 py-2 rounded-lg text-[11px] font-semibold flex flex-col items-center gap-0.5 ${noteFilter===f.id?'bg-purple-500 text-white shadow-md':'bg-gray-100 text-gray-500'}`}>
            <span className="text-sm">{f.icon}</span>
            <span>{f.label}</span>
            <span className={`text-[9px] px-1.5 rounded-full ${noteFilter===f.id?'bg-white/20':'bg-gray-200'}`}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      {noteFilter!=='discovery' && <SearchBar value={search} onChange={setSearch} placeholder="Tìm ghi chú / thí nghiệm..."/>}

      {/* Discovery aggregation tab */}
      {noteFilter==='discovery' ? (
        <DiscoveryAggregation discoveries={allDiscoveries} onJumpTo={(srcId) => { setNoteFilter('all'); setTimeout(() => setExpandedId(srcId), 100) }} />
      ) : filtered.length===0 ? (
        <div className="bg-white rounded-xl p-8 text-center">
          <div className="text-4xl mb-2">{noteFilter==='experiment'?'🔬':'📝'}</div>
          <p className="text-gray-500 text-sm">{search?'Không tìm thấy':'Chưa có'}</p>
          <button onClick={() => { setEditing(null); setShowForm(noteFilter==='experiment'?'experiment':'note') }} className="mt-3 text-purple-600 font-medium text-sm">+ Thêm</button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map(n => {
            const isExp = n.type==='experiment'
            const isOpen = expandedId===n.id
            const dCount = (n.discoveries||[]).length
            const formulaName = n.formula_id ? formulas.find(f=>f.id===n.formula_id)?.name : null
            const r = n.rating ? ratingCfg[n.rating] : null

            return (
              <div key={n.id} className={`bg-white rounded-xl shadow-sm overflow-hidden transition-all ${isOpen?'ring-2 ring-purple-400':''}`}>
                {/* Header */}
                <div className="flex items-start gap-2.5 px-4 py-3 cursor-pointer active:bg-gray-50" onClick={() => { setExpandedId(isOpen?null:n.id); setAddingDiscovery(null) }}>
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg flex-shrink-0 ${isExp?'bg-blue-50':n.type==='personal'?'bg-pink-50':'bg-gray-100'}`}>
                    {isExp?'🔬':n.type==='personal'?'👤':'📝'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap mb-1">
                      {n.is_pinned && <Pin size={11} className="text-amber-500"/>}
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${isExp?'bg-blue-50 text-blue-600':n.type==='personal'?'bg-pink-50 text-pink-600':'bg-gray-100 text-gray-500'}`}>
                        {isExp?'Thí nghiệm':n.type==='personal'?'Cá nhân':'Ghi chú'}
                      </span>
                      {r && <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold border ${r.cls}`}>{r.icon} {r.label}</span>}
                      {dCount>0 && <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-600 border border-amber-200">💡 {dCount}</span>}
                    </div>
                    <p className="text-sm font-semibold text-gray-800 truncate">{n.title}</p>
                    {formulaName && <p className="text-[11px] text-purple-600 font-medium mt-0.5">🧪 {formulaName}</p>}
                    {!isOpen && !isExp && n.content && <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{n.content}</p>}
                    <p className="text-[10px] text-gray-300 mt-1">{new Date(n.created_at).toLocaleDateString('vi-VN')}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 mt-1">
                    <button onClick={e => { e.stopPropagation(); handlePin(n) }} className={`p-1 rounded active:scale-90 ${n.is_pinned?'text-amber-500':'text-gray-300'}`}><Pin size={13}/></button>
                    {isOpen ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
                  </div>
                </div>

                {/* Expanded */}
                {isOpen && (
                  <div className="border-t border-gray-100 px-4 py-3 space-y-3">
                    {/* Note content */}
                    {!isExp && n.content && <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-wrap">{n.content}</p>}

                    {/* Experiment structured */}
                    {isExp && (
                      <div className="space-y-2">
                        {n.changes && (
                          <div className="bg-slate-50 rounded-lg p-3">
                            <p className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wide">🔧 Thay đổi</p>
                            <p className="text-[13px] text-slate-700 leading-relaxed whitespace-pre-wrap">{n.changes}</p>
                          </div>
                        )}
                        {n.observation && (
                          <div className="bg-green-50 rounded-lg p-3">
                            <p className="text-[10px] font-bold text-green-300 mb-1 uppercase tracking-wide">👁️ Quan sát</p>
                            <p className="text-[13px] text-green-800 leading-relaxed whitespace-pre-wrap">{n.observation}</p>
                          </div>
                        )}
                        {n.content && <p className="text-xs text-gray-500 bg-gray-50 p-2 rounded-lg">📝 {n.content}</p>}
                      </div>
                    )}

                    {/* Discoveries inline */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-amber-600">💡 Phát hiện</span>
                        {addingDiscovery!==n.id && (
                          <button onClick={e => { e.stopPropagation(); setAddingDiscovery(n.id); setDiscoveryText('') }}
                            className="text-[11px] font-bold text-amber-600 bg-amber-50 border border-dashed border-amber-300 rounded-lg px-2.5 py-1 active:scale-95">
                            💡+ Thêm
                          </button>
                        )}
                      </div>

                      {dCount>0 && (
                        <div className="space-y-1.5 mb-2">
                          {n.discoveries.map(d => (
                            <div key={d.id} className="flex items-start gap-2 bg-amber-50 rounded-lg px-3 py-2.5 border border-amber-200">
                              <span className="text-sm mt-0.5">💡</span>
                              <p className="text-[13px] text-amber-900 font-medium flex-1 leading-snug">{d.text}</p>
                              <button onClick={e => { e.stopPropagation(); handleRemoveDiscovery(n.id, d.id) }} className="text-amber-400 text-xs p-0.5 active:scale-90">✕</button>
                            </div>
                          ))}
                        </div>
                      )}

                      {dCount===0 && addingDiscovery!==n.id && <p className="text-xs text-gray-300 text-center py-2 italic">Chưa có phát hiện</p>}

                      {addingDiscovery===n.id && (
                        <div className="bg-amber-50 rounded-lg p-3 border-2 border-amber-300">
                          <textarea value={discoveryText} onChange={e => setDiscoveryText(e.target.value)} placeholder="VD: Ma Hoàng ≥12g mới đủ tác dụng..."
                            rows={2} autoFocus className="w-full px-3 py-2 border border-amber-200 rounded-lg text-[13px] resize-none bg-white" onClick={e => e.stopPropagation()}/>
                          <div className="flex gap-2 mt-2">
                            <button onClick={e => { e.stopPropagation(); setAddingDiscovery(null) }} className="flex-1 py-2 bg-gray-100 text-gray-500 rounded-lg text-xs font-medium">Hủy</button>
                            <button onClick={e => { e.stopPropagation(); handleAddDiscovery(n.id) }} disabled={!discoveryText.trim()}
                              className="flex-1 py-2 bg-amber-500 text-white rounded-lg text-xs font-bold disabled:opacity-50 active:scale-98">💡 Lưu</button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => { setEditing(n); setShowForm(n.type==='experiment'?'experiment':'note') }}
                        className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-purple-50 rounded-lg text-xs font-medium text-purple-600 active:scale-95"><Edit2 size={13}/> Sửa</button>
                      <button onClick={() => handleDelete(n)} className="px-3 py-2 bg-red-50 rounded-lg text-xs font-medium text-red-500 active:scale-95"><Trash2 size={13}/></button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* FAB - only note or experiment */}
      {noteFilter!=='discovery' && (
        <div className="fixed right-4 z-40 flex flex-col gap-2 items-end" style={{bottom:"calc(4.5rem + env(safe-area-inset-bottom, 0px))"}}>
          <button onClick={() => { setEditing(null); setShowForm('experiment') }}
            className="w-11 h-11 bg-blue-500 text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 text-lg">🔬</button>
          <button onClick={() => { setEditing(null); setShowForm('note') }}
            className="w-12 h-12 bg-purple-500 text-white rounded-full shadow-lg flex items-center justify-center active:scale-90"><Plus size={24}/></button>
        </div>
      )}

      {showForm==='note' && <NoteFormV2 isOpen onClose={() => { setShowForm(null); setEditing(null) }} note={editing?.type!=='experiment'?editing:null} formulas={formulas} onSave={handleSaveNote}/>}
      {showForm==='experiment' && <ExperimentForm isOpen onClose={() => { setShowForm(null); setEditing(null) }} note={editing?.type==='experiment'?editing:null} formulas={formulas} onSave={handleSaveNote}/>}
    </>
  )
}

// ============================================
// DISCOVERY AGGREGATION
// ============================================
function DiscoveryAggregation({ discoveries, onJumpTo }) {
  if (discoveries.length===0) return (
    <div className="bg-white rounded-xl p-8 text-center">
      <div className="text-4xl mb-2">💡</div>
      <p className="text-gray-500 text-sm">Chưa có phát hiện nào</p>
      <p className="text-xs text-gray-300 mt-1">Mở ghi chú hoặc thí nghiệm → bấm "💡+ Thêm"</p>
    </div>
  )

  return (
    <div>
      <p className="text-xs font-bold text-amber-700 mb-3">💡 Tổng hợp {discoveries.length} phát hiện</p>
      <div className="space-y-2.5">
        {discoveries.map(d => (
          <div key={d.id} className="bg-white rounded-xl shadow-sm overflow-hidden border-l-4 border-amber-400">
            <div className="px-4 py-3">
              <p className="text-[13px] font-semibold text-gray-800 leading-snug mb-2">💡 {d.text}</p>
              <div onClick={() => onJumpTo(d.sourceId)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98] transition-all ${d.sourceType==='experiment'?'bg-blue-50 border border-blue-200':'bg-gray-50 border border-gray-200'}`}>
                <span className="text-sm">{d.sourceType==='experiment'?'🔬':'📝'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-gray-400 font-medium">Nguồn: {d.sourceType==='experiment'?'Thí nghiệm':'Ghi chú'}</p>
                  <p className={`text-xs font-semibold truncate ${d.sourceType==='experiment'?'text-blue-600':'text-gray-700'}`}>{d.sourceTitle}</p>
                  {d.sourceFormula && <p className="text-[10px] text-purple-500 mt-0.5">🧪 {d.sourceFormula}</p>}
                </div>
                <ChevronLeft size={14} className="text-gray-300 rotate-180"/>
              </div>
              <p className="text-[10px] text-gray-300 mt-2">{new Date(d.created_at).toLocaleDateString('vi-VN')}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================
// NOTE FORM v2 (simple note)
// ============================================
function NoteFormV2({ isOpen, onClose, note, formulas, onSave, defaultType = 'note' }) {
  const [form, setForm] = useState({ title:'', content:'', formula_id:'', noteType:'note' })
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (isOpen) {
      if (note) setForm({ title:note.title, content:note.content||'', formula_id:note.formula_id||'', noteType:note.type||'note' })
      else setForm({ title:'', content:'', formula_id:'', noteType:defaultType })
    }
  }, [isOpen, note, defaultType])

  const handleSubmit = async () => {
    if (!form.title.trim()) return; setSaving(true)
    await onSave({ title:form.title.trim(), content:form.content, type:form.noteType, formula_id:form.formula_id||null, discoveries:note?.discoveries||[] })
    setSaving(false)
  }

  const noteTypes = [
    { id:'note', label:'📝 Công việc', desc:'Ghi chú liên quan đến công việc, công thức' },
    { id:'personal', label:'👤 Cá nhân', desc:'Ghi chú riêng tư, nhật ký, suy nghĩ' }
  ]

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={note?'Sửa ghi chú':'📝 Thêm ghi chú'}>
      <div className="space-y-3 p-5">
        {/* Note type selector */}
        <div><label className="text-xs text-gray-500 mb-1.5 block">Loại ghi chú</label>
          <div className="flex gap-2">
            {noteTypes.map(t => (
              <button key={t.id} onClick={() => setForm({...form, noteType:t.id})}
                className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-medium border-2 transition-all ${form.noteType===t.id ? 'border-purple-400 bg-purple-50 text-purple-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Tiêu đề *</label>
          <input type="text" value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder={form.noteType==='personal'?'VD: Suy nghĩ hôm nay...':'VD: Ma Hoàng - cách dùng'} autoFocus className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Nội dung</label>
          <textarea value={form.content} onChange={e => setForm({...form,content:e.target.value})} rows={4} placeholder="Chi tiết ghi chú..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>
        {form.noteType==='note' && formulas.length>0 && <div><label className="text-xs text-gray-500 mb-1 block">Liên kết công thức</label>
          <select value={form.formula_id} onChange={e => setForm({...form,formula_id:e.target.value})} className="w-full px-3 py-3 border border-gray-200 rounded-xl text-sm bg-white">
            <option value="">-- Không --</option>{formulas.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select></div>}
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSubmit} disabled={saving||!form.title.trim()} className="flex-1 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">{saving?'...':(note?'Cập nhật':'Thêm')}</button>
        </div>
      </div>
    </Modal>
  )
}

// ============================================
// EXPERIMENT FORM
// ============================================
function ExperimentForm({ isOpen, onClose, note, formulas, onSave }) {
  const [form, setForm] = useState({ title:'', formula_id:'', changes:'', observation:'', rating:'', content:'' })
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (isOpen) {
      if (note) setForm({ title:note.title, formula_id:note.formula_id||'', changes:note.changes||'', observation:note.observation||'', rating:note.rating||'', content:note.content||'' })
      else setForm({ title:'', formula_id:'', changes:'', observation:'', rating:'', content:'' })
    }
  }, [isOpen, note])

  const handleSubmit = async () => {
    if (!form.title.trim()) return; setSaving(true)
    await onSave({ title:form.title.trim(), type:'experiment', formula_id:form.formula_id||null, changes:form.changes, observation:form.observation, rating:form.rating, content:form.content, discoveries:note?.discoveries||[] })
    setSaving(false)
  }

  const ratings = [['good','⭐','Tốt','bg-green-50 text-green-600 border-green-300'],['fair','😐','Tạm','bg-amber-50 text-amber-600 border-amber-300'],['bad','❌','Kém','bg-red-50 text-red-500 border-red-300']]

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={note?'Sửa thí nghiệm':'🔬 Thêm thí nghiệm'}>
      <div className="space-y-3 p-5">
        <div><label className="text-xs text-gray-500 mb-1 block">Tiêu đề *</label>
          <input type="text" value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="VD: Giảm Ma Hoàng 14g → 10g" autoFocus className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">Công thức</label>
          <select value={form.formula_id} onChange={e => setForm({...form,formula_id:e.target.value})} className="w-full px-3 py-3 border border-blue-200 rounded-xl text-sm bg-white">
            <option value="">-- Chọn --</option>{formulas.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select></div>
        <div><label className="text-xs text-gray-500 mb-1 block">🔧 Thay đổi gì?</label>
          <textarea value={form.changes} onChange={e => setForm({...form,changes:e.target.value})} rows={2} placeholder="VD: Ma Hoàng từ 14g giảm xuống 10g"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>
        <div><label className="text-xs text-gray-500 mb-1 block">👁️ Kết quả quan sát</label>
          <textarea value={form.observation} onChange={e => setForm({...form,observation:e.target.value})} rows={3} placeholder="VD: Vy không toát mồ hôi, M có toát nhẹ..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm resize-none"/></div>
        <div>
          <label className="text-xs text-gray-500 mb-1.5 block">Đánh giá</label>
          <div className="flex gap-2">
            {ratings.map(([key,icon,label,cls]) => (
              <button key={key} onClick={() => setForm({...form,rating:form.rating===key?'':key})}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border-2 transition-all ${form.rating===key?cls+' shadow-sm':'bg-white text-gray-400 border-gray-200'}`}>
                <span className="text-lg">{icon}</span>{label}
              </button>
            ))}
          </div>
        </div>
        <div><label className="text-xs text-gray-500 mb-1 block">Ghi chú thêm</label>
          <input type="text" value={form.content} onChange={e => setForm({...form,content:e.target.value})} placeholder="Ghi chú, mẹo..."
            className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm"/></div>
        <div className="flex gap-2 pt-2">
          <button onClick={onClose} className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Hủy</button>
          <button onClick={handleSubmit} disabled={saving||!form.title.trim()} className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-bold text-sm shadow-md disabled:opacity-50 active:scale-98">{saving?'...':(note?'Cập nhật':'Thêm')}</button>
        </div>
      </div>
    </Modal>
  )
}


// ============================================
// LAB CATEGORY MANAGER
// ============================================
function LabCategoryManager({ isOpen, onClose, categories, onChanged, toast }) {
  const [newName, setNewName] = useState(''); const [saving, setSaving] = useState(false)
  const handleAdd = async () => {
    if(!newName.trim()) return
    if(categories.some(c => c.name.toLowerCase()===newName.trim().toLowerCase())) { toast.error('Đã tồn tại'); return }
    setSaving(true)
    try { await createLabCategory(newName.trim()); toast.success('Đã thêm'); setNewName(''); onChanged() }
    catch(err) { toast.error('Lỗi: '+err.message) } finally { setSaving(false) }
  }
  const handleDelete = async (cat) => {
    if(!confirm(`Xóa "${cat.name}"?`)) return
    try { await deleteLabCategory(cat.id); toast.success('Đã xóa'); onChanged() } catch { toast.error('Lỗi') }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="⚙️ Phân loại công thức">
      <div className="space-y-4 p-5">
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {categories.length===0 ? <p className="text-sm text-gray-400 text-center py-4">Chưa có</p> : categories.map(cat => (
            <div key={cat.id} className="flex items-center justify-between px-3 py-2.5 bg-gray-50 rounded-lg">
              <span className="text-sm font-medium text-gray-700">{cat.name}</span>
              <button onClick={() => handleDelete(cat)} className="p-1.5 text-gray-400 hover:text-red-500 active:scale-90"><Trash2 size={15}/></button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Tên mới..."
            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-sm" onKeyDown={e => { if(e.key==='Enter') handleAdd() }}/>
          <button onClick={handleAdd} disabled={saving||!newName.trim()} className="px-4 py-3 bg-purple-500 text-white rounded-xl font-bold text-sm disabled:opacity-50 active:scale-95">{saving?'...':'+ Thêm'}</button>
        </div>
        <button onClick={onClose} className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm">Đóng</button>
      </div>
    </Modal>
  )
}
