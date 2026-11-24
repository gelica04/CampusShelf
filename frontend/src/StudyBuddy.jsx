import React, { useEffect, useMemo, useState } from 'react'
import { Bell, BookOpen, CalendarDays, CheckCircle2, Clock, Plus, Send, Sparkles, Trash2, X } from 'lucide-react'
import { api, peso } from './api'
import './StudyBuddy.css'

const initialMessage = { role: 'assistant', text: "Hi there! ✨ I'm your CampusShelf Study Buddy. Ask me for study help or book recommendations." }
const tips = [
  'Try a 25-minute focus session, then take a five-minute break.',
  'Test yourself on a lesson before rereading your notes.',
  'Break a large assignment into three small steps.',
  'Review yesterday’s notes for ten minutes today.',
]

export default function StudyBuddy({ user, token, onClose }) {
  const storageKey = `campusshelf_reminders_${user?.id || 'guest'}`
  const [tasks, setTasks] = useState(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '[]') } catch { return [] }
  })
  const [subject, setSubject] = useState('')
  const [task, setTask] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [now, setNow] = useState(Date.now())
  const [tipIndex, setTipIndex] = useState(0)
  const [tipPopup, setTipPopup] = useState(false)
  const [messages, setMessages] = useState([initialMessage])
  const [chatInput, setChatInput] = useState('')
  const [sending, setSending] = useState(false)
  const [chatError, setChatError] = useState('')

  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(tasks)) }, [storageKey, tasks])
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [])

  const firstName = user?.full_name?.trim().split(/\s+/)[0] || 'Student'
  const dueTasks = useMemo(() => tasks.filter(item => {
    if (item.completed) return false
    const due = new Date(`${item.date}T${item.time}`).getTime()
    return Number.isFinite(due) && due <= now && due > now - 86400000
  }), [tasks, now])
  const sortedTasks = useMemo(() => [...tasks].sort((a,b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)), [tasks])

  function addTask(event) {
    event.preventDefault()
    if (!subject.trim() || !task.trim() || !date || !time) return
    setTasks(prev => [...prev, { id: crypto.randomUUID(), subject: subject.trim(), task: task.trim(), date, time, completed: false }])
    setSubject(''); setTask(''); setDate(''); setTime('')
  }
  function toggleTask(id) { setTasks(prev => prev.map(t => t.id === id ? {...t, completed: !t.completed} : t)) }
  function removeTask(id) { setTasks(prev => prev.filter(t => t.id !== id)) }

  async function sendMessage(event) {
    event.preventDefault()
    const message = chatInput.trim()
    if (!message || sending) return
    setMessages(prev => [...prev, { role: 'user', text: message }])
    setChatInput(''); setSending(true); setChatError('')
    try {

if (!navigator.onLine) {
  throw new Error(
    'You are offline. Please reconnect to use AI Study Buddy.'
  )
}

      const data = await api('/ai/assistant', { method: 'POST', token, body: { message } })
      const picks = (data?.recommendations || []).map(book => `${book.name} (${peso(book.price)}): ${book.reason || book.explanation || ''}`).join('\n')
      const reply = [data?.message || data?.answer || '', picks].filter(Boolean).join('\n\n') || 'I could not find a suggestion yet. Try asking another question.'
      setMessages(prev => [...prev, { role: 'assistant', text: reply }])
    } catch (error) {
      setChatError(error.message || 'Could not reach the AI assistant.')
    } finally { setSending(false) }
  }

  return <div className="buddy-overlay" role="dialog" aria-modal="true" aria-label="CampusShelf Study Buddy">
    <section className="buddy-panel">
      <button className="buddy-close" onClick={onClose} aria-label="Close Study Buddy"><X size={21}/></button>
      <div className="buddy-header">
        <div className="buddy-character"><BookOpen size={35}/><span>✦</span></div>
        <p className="buddy-eyebrow">YOUR PERSONAL STUDY COMPANION</p>
        <h1>You've got this, {firstName}!</h1>
        <p>Plan your study time, stay on track, and ask your AI Buddy for a little help.</p>
      </div>

      {dueTasks.length > 0 && <div className="buddy-alert" role="status"><Bell size={20}/><span>Time to study! {dueTasks[0].subject}: {dueTasks[0].task}</span></div>}

      <div className="buddy-columns">
        <div className="buddy-planner">
          <section className="buddy-card">
            <h2><CalendarDays size={19}/> My study planner</h2>
            <form onSubmit={addTask} className="buddy-form">
              <label>Subject<input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Database Systems" required/></label>
              <label>Task<input value={task} onChange={e => setTask(e.target.value)} placeholder="Review Chapter 3" required/></label>
              <div className="buddy-fields">
                <label>Date<input type="date" value={date} onChange={e => setDate(e.target.value)} required/></label>
                <label>Time<input type="time" value={time} onChange={e => setTime(e.target.value)} required/></label>
              </div>
              <button className="buddy-primary" type="submit"><Plus size={17}/> Save reminder</button>
            </form>
          </section>
          <section className="buddy-card">
            <h2><Bell size={19}/> My reminders ({tasks.length})</h2>
            {!tasks.length ? <p className="buddy-empty">No reminders yet. Add a study task above! ✨</p> : <div className="buddy-task-list">{sortedTasks.map(item => <div className={`buddy-task ${item.completed ? 'is-complete' : ''}`} key={item.id}>
              <button onClick={() => toggleTask(item.id)} aria-label={`Toggle ${item.task}`}><CheckCircle2 size={21}/></button>
              <div><strong>{item.subject}</strong><p>{item.task}</p><small><Clock size={12}/> {item.date} · {item.time}</small></div>
              <button onClick={() => removeTask(item.id)} aria-label={`Delete ${item.task}`}><Trash2 size={16}/></button>
            </div>)}</div>}
          </section>
          <section className="buddy-card buddy-tip"><h2><Sparkles size={19}/> A little study tip</h2><p>{tips[tipIndex]}</p><button onClick={() => {setTipIndex(i => (i + 1) % tips.length);setTipPopup(true)}}>Another tip ✦</button></section>
        </div>

        <section className="buddy-chat">
          <div className="buddy-chat-heading"><span className="buddy-chat-avatar"><Sparkles size={20}/></span><div><h2>Chat with AI Buddy</h2><p>Study questions & real bookstore suggestions</p></div></div>
          <div className="buddy-messages" aria-live="polite">
            {messages.map((message, index) => <div className={`buddy-message ${message.role}`} key={index}>{message.text}</div>)}
            {sending && <div className="buddy-message assistant">Thinking of a helpful answer… ✨</div>}
          </div>
          {chatError && <p className="buddy-chat-error" role="alert">{chatError}</p>}
          <form onSubmit={sendMessage} className="buddy-chat-form">
            <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Ask about lessons or books..." maxLength={1000} aria-label="Message to AI Study Buddy"/>
            <button type="submit" disabled={!chatInput.trim() || sending} aria-label="Send message"><Send size={18}/></button>
          </form>
          <p className="buddy-chat-disclaimer">AI answers can be inaccurate. Double-check important information.</p>
        </section>
      </div>
      {tipPopup && <div className="buddy-pop-backdrop" role="presentation"><div className="buddy-pop-card" role="dialog" aria-modal="true" aria-labelledby="buddy-tip-title"><span className="buddy-pop-icon">✨</span><h2 id="buddy-tip-title">A fresh study tip!</h2><p>{tips[tipIndex]}</p><button className="buddy-pop-primary" onClick={() => setTipPopup(false)}>Got it!</button></div></div>}
    </section>
  </div>
}

/** Always mounted while a customer is logged in, even when the planner drawer is closed. */
export function StudyReminderPopup({ user, onOpenBuddy }) {
  const [dueTask, setDueTask] = useState(null)
  const storageKey = `campusshelf_reminders_${user?.id || 'guest'}`

  useEffect(() => {
    function checkReminders() {
      let saved = []
      try { saved = JSON.parse(localStorage.getItem(storageKey) || '[]') } catch { saved = [] }
      if (!Array.isArray(saved)) saved = []
      const now = Date.now()
      const due = saved.find(item => {
        if (item.completed || !item.date || !item.time) return false
        const scheduled = new Date(`${item.date}T${item.time}`).getTime()
        const alertKey = `campusshelf_reminder_seen_${storageKey}_${item.id}_${item.date}_${item.time}`
        return Number.isFinite(scheduled) && scheduled <= now && now - scheduled < 86400000 && !sessionStorage.getItem(alertKey)
      })
      setDueTask(current => current || due || null)
    }
    checkReminders()
    const timer = setInterval(checkReminders, 10000)
    return () => clearInterval(timer)
  }, [storageKey])

  if (!dueTask) return null
  function dismiss() {
    sessionStorage.setItem(`campusshelf_reminder_seen_${storageKey}_${dueTask.id}_${dueTask.date}_${dueTask.time}`, '1')
    setDueTask(null)
  }

  return <div className="buddy-pop-backdrop buddy-global-reminder" role="presentation"><div className="buddy-pop-card" role="alertdialog" aria-modal="true" aria-labelledby="buddy-reminder-title" aria-describedby="buddy-reminder-description">
    <span className="buddy-pop-icon">🔔</span>
    <h2 id="buddy-reminder-title">Time to study!</h2>
    <p id="buddy-reminder-description">Your reminder for <strong>{dueTask.subject}</strong>: {dueTask.task}</p>
    <small>{dueTask.date} · {dueTask.time}</small>
    <div className="buddy-pop-actions"><button onClick={dismiss}>Dismiss</button><button className="buddy-pop-primary" onClick={() => {dismiss();onOpenBuddy()}}>Open Study Buddy</button></div>
  </div></div>
}
