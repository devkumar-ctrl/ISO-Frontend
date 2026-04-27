import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { tasksApi, organizationsApi } from '../api/client'
import { Plus, Search, Filter, MoreVertical, Calendar, User, Tag, X, Edit2, Trash2, GripVertical, CheckCircle, Clock, AlertCircle, ArrowRight } from 'lucide-react'

const priorityColors = {
  'Critical': 'bg-danger text-white',
  'High': 'bg-warning text-black',
  'Medium': 'bg-primary text-white',
  'Low': 'bg-zinc-600 text-white'
}

const taskCategories = ['Policy', 'Gap', 'Risk', 'Training', 'Evidence', 'Audit', 'Technical']

const columns = [
  { id: 'todo', title: 'To Do', color: 'text-zinc-400' },
  { id: 'inProgress', title: 'In Progress', color: 'text-primary' },
  { id: 'review', title: 'Review', color: 'text-warning' },
  { id: 'done', title: 'Done', color: 'text-success' }
]

export default function Tasks() {
  const [tasks, setTasks] = useState({ todo: [], inProgress: [], review: [], done: [] })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [draggedTask, setDraggedTask] = useState(null)
  const [draggedColumn, setDraggedColumn] = useState(null)
  const [organizations, setOrganizations] = useState([])
  const [selectedOrganizationId, setSelectedOrganizationId] = useState('')

  const [formData, setFormData] = useState({
    title: '',
    category: '',
    priority: 'Medium',
    assignee: '',
    dueDate: '',
    description: ''
  })

  useEffect(() => {
    loadOrganizations()
  }, [])

  useEffect(() => {
    if (selectedOrganizationId) loadTasks(selectedOrganizationId)
  }, [selectedOrganizationId])

  const loadOrganizations = async () => {
    try {
      const data = await organizationsApi.getAll()
      const orgs = data.organizations || []
      setOrganizations(orgs)
      if (!selectedOrganizationId && orgs.length > 0) {
        setSelectedOrganizationId(orgs[0].id)
      }
    } catch {
      setOrganizations([])
    }
  }

  const loadTasks = async (organizationId) => {
    setLoading(true)
    try {
      const data = await tasksApi.getAll(organizationId)
      if (data.tasks) {
        const grouped = { todo: [], inProgress: [], review: [], done: [] }
        data.tasks.forEach(t => {
          const col = t.status || 'todo'
          if (grouped[col]) grouped[col].push(t)
        })
        setTasks(grouped)
      }
    } catch (err) {
      setTasks({ todo: [], inProgress: [], review: [], done: [] })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingTask) {
        await tasksApi.update(editingTask.id, formData)
      } else {
        await tasksApi.create({ ...formData, organization_id: selectedOrganizationId })
      }
      await loadTasks(selectedOrganizationId)
    } catch (err) {
      const newTask = { ...formData, id: Date.now() }
      if (editingTask) {
        setTasks((prev) => {
          const next = { ...prev }
          Object.keys(next).forEach((col) => {
            next[col] = next[col].map((t) => (t.id === editingTask.id ? { ...t, ...formData } : t))
          })
          return next
        })
      } else {
        setTasks(prev => ({ ...prev, todo: [...prev.todo, newTask] }))
      }
    }
    closeModal()
  }

  const handleDelete = async (taskId, columnId) => {
    if (!confirm('Delete this task?')) return
    try {
      await tasksApi.delete(taskId)
    } catch (err) {}
    setTasks(prev => ({
      ...prev,
      [columnId]: prev[columnId].filter(t => t.id !== taskId)
    }))
  }

  const handleDragStart = (e, task, column) => {
    setDraggedTask(task)
    setDraggedColumn(column)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
  }

  const handleDrop = async (e, targetColumn) => {
    e.preventDefault()
    if (!draggedTask || !draggedColumn) return
    
    const targetTasks = tasks[targetColumn].filter(t => t.id !== draggedTask.id)
    setTasks(prev => ({
      ...prev,
      [draggedColumn]: prev[draggedColumn].filter(t => t.id !== draggedTask.id),
      [targetColumn]: [...targetTasks, draggedTask]
    }))

    if (draggedColumn !== targetColumn) {
      try {
        await tasksApi.update(draggedTask.id, { status: targetColumn })
      } catch (err) {}
    }

    setDraggedTask(null)
    setDraggedColumn(null)
  }

  const openModal = (task = null, column = 'todo') => {
    if (task) {
      setEditingTask(task)
      setFormData(task)
    } else {
      setEditingTask(null)
      setFormData({ title: '', category: '', priority: 'Medium', assignee: '', dueDate: '', description: '' })
    }
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    setEditingTask(null)
  }

  const filteredTasks = (columnTasks) => columnTasks.filter(t => {
    const matchesSearch = t.title?.toLowerCase().includes(search.toLowerCase())
    const matchesCategory = !filterCategory || t.category === filterCategory
    return matchesSearch && matchesCategory
  })

  const getTaskCounts = () => ({
    todo: tasks.todo.length,
    inProgress: tasks.inProgress.length,
    review: tasks.review.length,
    done: tasks.done.length
  })

  return (
    <Layout>
      <div className="space-y-6 h-full">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Tasks</h1>
            <p className="text-zinc-500 mt-1">Manage compliance tasks</p>
          </div>
          <button onClick={() => openModal()} className="btn-primary flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>New Task</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <select value={selectedOrganizationId} onChange={(e) => setSelectedOrganizationId(e.target.value)} className="input-field w-full sm:w-72">
            {organizations.map((org) => (
              <option key={org.id} value={org.id}>{org.name}</option>
            ))}
          </select>
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-12"
            />
          </div>
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="input-field w-full sm:w-40"
          >
            <option value="">All Categories</option>
            {taskCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map(col => {
            const colTasks = filteredTasks(tasks[col.id] || [])
            return (
              <div
                key={col.id}
                className="flex-shrink-0 w-72 lg:w-80"
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, col.id)}
              >
                <div className={`flex items-center justify-between mb-3 pb-3 border-b-2 ${col.id === 'todo' ? 'border-zinc-600' : col.id === 'inProgress' ? 'border-primary' : col.id === 'review' ? 'border-warning' : 'border-success'}`}>
                  <h3 className={`font-semibold ${col.color}`}>{col.title}</h3>
                  <span className="text-xs bg-dark-700 px-2 py-1 rounded-full text-zinc-400">{colTasks.length}</span>
                </div>
                <div className="space-y-3 min-h-[200px] max-h-[calc(100vh-300px)] overflow-y-auto">
                  {loading ? (
                    <div className="text-center py-8 text-zinc-500">Loading...</div>
                  ) : colTasks.length === 0 ? (
                    <div className="text-center py-8 text-zinc-600 text-sm">No tasks</div>
                  ) : (
                    colTasks.map(task => (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task, col.id)}
                        className="card p-4 cursor-move hover:border-primary/30 transition"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <span className={`text-xs px-2 py-0.5 rounded ${priorityColors[task.priority] || 'bg-zinc-600 text-white'}`}>
                            {task.priority}
                          </span>
                          <div className="flex items-center gap-1">
                            <button onClick={() => openModal(task, col.id)} className="p-1 hover:bg-white/5 rounded">
                              <Edit2 className="w-3 h-3 text-zinc-500" />
                            </button>
                            <button onClick={() => handleDelete(task.id, col.id)} className="p-1 hover:bg-danger/10 rounded">
                              <Trash2 className="w-3 h-3 text-zinc-500 hover:text-danger" />
                            </button>
                          </div>
                        </div>
                        <h4 className="font-medium text-white text-sm mb-2">{task.title}</h4>
                        <div className="flex items-center gap-3 text-xs text-zinc-500">
                          {task.category && (
                            <span className="flex items-center gap-1">
                              <Tag className="w-3 h-3" />{task.category}
                            </span>
                          )}
                          {task.assignee && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />{task.assignee}
                            </span>
                          )}
                        </div>
                        {task.dueDate && (
                          <div className={`flex items-center gap-1 mt-2 text-xs ${
                            new Date(task.dueDate) < new Date() ? 'text-danger' : 'text-zinc-500'
                          }`}>
                            <Clock className="w-3 h-3" />
                            {task.dueDate}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-white/5">
              <h2 className="text-xl font-semibold text-white">
                {editingTask ? 'Edit Task' : 'New Task'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-white/5 rounded-lg">
                <X className="w-5 h-5 text-zinc-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Task Title</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field min-h-[80px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select</option>
                    {taskCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    className="input-field"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Assignee</label>
                  <input
                    type="text"
                    value={formData.assignee}
                    onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                    className="input-field"
                    placeholder="Name"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="input-field"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={closeModal} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">
                  {editingTask ? 'Update Task' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  )
}