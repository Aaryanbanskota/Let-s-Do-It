import React, { useState } from 'react';
import { lsGet, lsSet } from '../utils/helpers';

const DEFAULT_TASKS = [
  { id:1, title:'Daily Study Session', desc:'Complete your daily study goal to earn a streak day', type:'time', active:true },
  { id:2, title:'Read a Chapter', desc:'Read at least one chapter of your current book', type:'checkbox', active:true },
];

export default function AdminPage({ navigate }) {
  const [goalMin, setGoalMin] = useState(() => lsGet('ldi_goal_minutes', 120));
  const [tasks, setTasks] = useState(() => lsGet('ldi_admin_tasks', DEFAULT_TASKS));
  const [newTask, setNewTask] = useState({ title: '', desc: '', type: 'checkbox' });
  const [books, setBooks] = useState(() => lsGet('ldi_books', [
    { id:1, title:'Atomic Habits',  read:true,  url:'https://www.amazon.com/s?k=Atomic+Habits' },
    { id:2, title:'Deep Work',      read:false, url:'https://www.amazon.com/s?k=Deep+Work' },
    { id:3, title:'The 5 AM Club',  read:false, url:'https://www.amazon.com/s?k=The+5+AM+Club' },
    { id:4, title:"Can't Hurt Me",  read:false, url:'https://www.amazon.com/s?k=Cant+Hurt+Me' },
  ]));
  const [newBook, setNewBook] = useState({ title: '', url: '' });
  const [savedMessage, setSavedMessage] = useState('');

  const triggerSaveNotification = (msg) => {
    setSavedMessage(msg);
    setTimeout(() => setSavedMessage(''), 2000);
  };

  const handleGoalChange = (val) => {
    const min = Number(val);
    setGoalMin(min);
    lsSet('ldi_goal_minutes', min);
    triggerSaveNotification('Daily Goal Updated!');
  };

  const toggleTask = (id) => {
    const updated = tasks.map(t => t.id === id ? { ...t, active: !t.active } : t);
    setTasks(updated);
    lsSet('ldi_admin_tasks', updated);
    triggerSaveNotification('Task Status Updated!');
  };

  const deleteTask = (id) => {
    const updated = tasks.filter(t => t.id !== id);
    setTasks(updated);
    lsSet('ldi_admin_tasks', updated);
    triggerSaveNotification('Task Removed!');
  };

  const addTask = () => {
    if (!newTask.title.trim()) return;
    const updated = [...tasks, { ...newTask, id: Date.now(), active: true }];
    setTasks(updated);
    lsSet('ldi_admin_tasks', updated);
    setNewTask({ title: '', desc: '', type: 'checkbox' });
    triggerSaveNotification('New Task Added!');
  };

  const deleteBook = (id) => {
    const updated = books.filter(b => b.id !== id);
    setBooks(updated);
    lsSet('ldi_books', updated);
    triggerSaveNotification('Book Removed!');
  };

  const addBook = () => {
    if (!newBook.title.trim()) return;
    const updated = [...books, { id: Date.now(), title: newBook.title, read: false, url: newBook.url || 'https://www.amazon.com' }];
    setBooks(updated);
    lsSet('ldi_books', updated);
    setNewBook({ title: '', url: '' });
    triggerSaveNotification('New Book Added!');
  };

  return (
    <div className="admin-page" style={{ background: '#121314', minHeight: '100vh', color: '#fff' }}>
      <nav className="navbar" style={{ background: '#1e1f23', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="nav-logo clickable-logo" onClick={() => navigate('/')} title="Back">
          <span className="admin-back-arrow">←</span>
          <h1 className="nav-brand" style={{ margin: 0, fontSize: 20, background: 'linear-gradient(90deg, #FF8C00, #FFA500)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Admin Portal</h1>
        </div>
        <div className="admin-status-bar">
          {savedMessage && <span className="admin-toast">✓ {savedMessage}</span>}
          <span className="admin-badge-on">⚙ Administrator Mode</span>
        </div>
      </nav>

      <main className="admin-main" style={{ maxWidth: 900, margin: '0 auto', padding: '40px 20px' }}>
        {/* Streak Goal Settings */}
        <section className="admin-section" style={{ background: '#242528', padding: 30, borderRadius: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.4)', marginBottom: 40 }}>
          <h2 className="admin-section-title" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 20, marginBottom: 20, fontSize: 22, color: '#fff' }}>🎯 Streak Resolution & Target Configuration</h2>
          <div className="admin-card" style={{ background: 'transparent', padding: 0, boxShadow: 'none' }}>
            <div className="admin-rule-row">
              <div className="admin-rule-info">
                <h3 className="admin-rule-title">Daily Study Session Threshold</h3>
                <p className="admin-rule-desc">
                  Adjust the default daily focused study target. Changes persist instantly to localStorage.
                </p>
              </div>
              <div className="admin-goal-input-group">
                <input 
                  type="range" 
                  min={15} 
                  max={300} 
                  step={15} 
                  value={goalMin} 
                  className="admin-slider"
                  onChange={e => handleGoalChange(e.target.value)}
                />
                <div className="admin-slider-val">
                  <strong>{goalMin} minutes</strong>
                  <span>({Math.floor(goalMin/60)}h {goalMin%60 > 0 ? `${goalMin%60}m` : ''})</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Global Task Manager */}
        <section className="admin-section" style={{ background: '#242528', padding: 30, borderRadius: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.4)', marginBottom: 40 }}>
          <h2 className="admin-section-title" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 20, marginBottom: 20, fontSize: 22, color: '#fff' }}>📋 Global Daily Tasks Registry</h2>
          <div className="admin-card" style={{ background: 'transparent', padding: 0, boxShadow: 'none' }}>
            <div className="admin-task-list">
              {tasks.map(task => (
                <div key={task.id} className={`admin-task-row ${!task.active?'admin-task-row--off':''}`}>
                  <span className="admin-task-badge">{task.type}</span>
                  <div className="admin-task-info">
                    <span className="admin-task-title">{task.title}</span>
                    {task.desc && <span className="admin-task-desc">{task.desc}</span>}
                  </div>
                  <div className="admin-task-actions">
                    <button
                      className={`admin-task-toggle ${task.active?'admin-task-toggle--on':'admin-task-toggle--off'}`}
                      onClick={() => toggleTask(task.id)}>
                      {task.active ? 'Active' : 'Disabled'}
                    </button>
                    <button className="admin-task-del" onClick={() => deleteTask(task.id)}>✕</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-add-task">
              <p className="admin-add-label">Register New Task</p>
              <div className="admin-add-row">
                <input className="admin-input" placeholder="Task title *"
                  value={newTask.title} onChange={e=>setNewTask({...newTask,title:e.target.value})}/>
                <input className="admin-input admin-input--grow" placeholder="Description"
                  value={newTask.desc} onChange={e=>setNewTask({...newTask,desc:e.target.value})}/>
                <select className="admin-select" value={newTask.type}
                  onChange={e=>setNewTask({...newTask,type:e.target.value})}>
                  <option value="checkbox">Checkbox</option>
                  <option value="time">Time-based</option>
                  <option value="count">Count-based</option>
                </select>
                <button className="admin-add-btn" onClick={addTask}>Add Task</button>
              </div>
            </div>
          </div>
        </section>

        {/* Book Catalog Manager */}
        <section className="admin-section" style={{ background: '#242528', padding: 30, borderRadius: 24, boxShadow: '0 20px 40px rgba(0,0,0,0.4)', marginBottom: 40 }}>
          <h2 className="admin-section-title" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: 20, marginBottom: 20, fontSize: 22, color: '#fff' }}>📚 Reading Catalog Registry</h2>
          <div className="admin-card" style={{ background: 'transparent', padding: 0, boxShadow: 'none' }}>
            <div className="admin-task-list">
              {books.map(book => (
                <div key={book.id} className="admin-task-row">
                  <span className="admin-task-badge">Book</span>
                  <div className="admin-task-info">
                    <span className="admin-task-title">{book.title}</span>
                    <span className="admin-task-desc">{book.url}</span>
                  </div>
                  <div className="admin-task-actions">
                    <button className="admin-task-del" onClick={() => deleteBook(book.id)}>✕</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="admin-add-task">
              <p className="admin-add-label">Catalog New Book Entry</p>
              <div className="admin-add-row">
                <input className="admin-input" placeholder="Book Title *"
                  value={newBook.title} onChange={e=>setNewBook({...newBook,title:e.target.value})}/>
                <input className="admin-input admin-input--grow" placeholder="Purchase / Info URL (e.g. Amazon)"
                  value={newBook.url} onChange={e=>setNewBook({...newBook,url:e.target.value})}/>
                <button className="admin-add-btn" onClick={addBook}>Catalog Entry</button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
