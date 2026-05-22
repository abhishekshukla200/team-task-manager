import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { projectsAPI, tasksAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus, Settings, ClipboardList, Trello, Calendar, AlertTriangle, Trash2, X, Clock, User
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProjectDetail() {
  const { id: projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'list'

  // Create Task states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskStatus, setTaskStatus] = useState('TODO');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskAssigneeId, setTaskAssigneeId] = useState('');
  const [creatingTask, setCreatingTask] = useState(false);

  // Task Detail & Edit states
  const [selectedTask, setSelectedTask] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState('MEDIUM');
  const [editStatus, setEditStatus] = useState('TODO');
  const [editDueDate, setEditDueDate] = useState('');
  const [editAssigneeId, setEditAssigneeId] = useState('');
  const [updatingTask, setUpdatingTask] = useState(false);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const res = await projectsAPI.get(projectId);
      setProject(res.data.project);
    } catch (err) {
      toast.error('Failed to load project details');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [projectId]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return toast.error('Task title is required');

    try {
      setCreatingTask(true);
      await tasksAPI.create(projectId, {
        title: taskTitle,
        description: taskDesc,
        priority: taskPriority,
        status: taskStatus,
        dueDate: taskDueDate || null,
        assigneeId: taskAssigneeId || null,
      });
      toast.success('Task created successfully!');
      setShowCreateModal(false);
      // Reset form
      setTaskTitle('');
      setTaskDesc('');
      setTaskPriority('MEDIUM');
      setTaskStatus('TODO');
      setTaskDueDate('');
      setTaskAssigneeId('');
      // Reload project details
      fetchProjectDetails();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create task');
    } finally {
      setCreatingTask(false);
    }
  };

  const handleOpenTaskDetails = (task) => {
    setSelectedTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
    setEditPriority(task.priority);
    setEditStatus(task.status);
    setEditDueDate(task.dueDate ? new Date(task.dueDate).toISOString().substring(0, 10) : '');
    setEditAssigneeId(task.assigneeId || '');
    setShowDetailModal(true);
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    if (!editTitle.trim()) return toast.error('Task title is required');

    try {
      setUpdatingTask(true);
      await tasksAPI.update(selectedTask.id, {
        title: editTitle,
        description: editDesc,
        priority: editPriority,
        status: editStatus,
        dueDate: editDueDate || null,
        assigneeId: editAssigneeId || null,
      });
      toast.success('Task updated successfully!');
      setShowDetailModal(false);
      fetchProjectDetails();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update task');
    } finally {
      setUpdatingTask(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
      setUpdatingTask(true);
      await tasksAPI.delete(selectedTask.id);
      toast.success('Task deleted successfully!');
      setShowDetailModal(false);
      fetchProjectDetails();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete task');
    } finally {
      setUpdatingTask(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span style={{ color: 'var(--clr-text-muted)', fontSize: 14 }}>Loading workspace...</span>
      </div>
    );
  }

  const isProjectAdmin = project.ownerId === user.id || project.members.some(
    (m) => m.userId === user.id && m.role === 'ADMIN'
  );

  const tasks = project.tasks || [];
  
  // Filter tasks by status for Kanban columns
  const todoTasks = tasks.filter((t) => t.status === 'TODO');
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS');
  const doneTasks = tasks.filter((t) => t.status === 'DONE');

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <div>
          <h1 className="topbar-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            📁 {project.name}
          </h1>
          <span style={{ color: 'var(--clr-text-muted)', fontSize: '12px' }}>
            {project.description || 'No project description'}
          </span>
        </div>

        <div className="topbar-actions">
          {/* View Toggles */}
          <div style={{ display: 'flex', background: 'var(--clr-surface-2)', padding: '3px', borderRadius: 'var(--radius-md)', border: '1px solid var(--clr-border)' }}>
            <button
              className={`btn btn-ghost btn-sm ${viewMode === 'kanban' ? 'btn-primary' : ''}`}
              style={{ padding: '6px 12px', background: viewMode === 'kanban' ? 'var(--clr-primary)' : 'transparent', color: viewMode === 'kanban' ? 'white' : 'var(--clr-text-muted)' }}
              onClick={() => setViewMode('kanban')}
            >
              <Trello size={14} /> Kanban
            </button>
            <button
              className={`btn btn-ghost btn-sm ${viewMode === 'list' ? 'btn-primary' : ''}`}
              style={{ padding: '6px 12px', background: viewMode === 'list' ? 'var(--clr-primary)' : 'transparent', color: viewMode === 'list' ? 'white' : 'var(--clr-text-muted)' }}
              onClick={() => setViewMode('list')}
            >
              <ClipboardList size={14} /> List
            </button>
          </div>

          {isProjectAdmin && (
            <Link to={`/projects/${projectId}/settings`} className="btn btn-secondary btn-sm">
              <Settings size={14} /> Settings
            </Link>
          )}

          <button className="btn btn-primary btn-sm" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} /> New Task
          </button>
        </div>
      </header>

      <div className="page-wrapper">
        
        {/* Kanban Board View */}
        {viewMode === 'kanban' ? (
          <div className="kanban-board">
            
            {/* TODO column */}
            <div className="kanban-col">
              <div className="kanban-col-header">
                <h3 className="kanban-col-title">
                  <span className="kanban-dot" style={{ background: 'var(--clr-todo)' }} /> To Do
                </h3>
                <span className="kanban-count">{todoTasks.length}</span>
              </div>
              <div className="kanban-col-body">
                {todoTasks.map(task => (
                  <div key={task.id} className="task-card" onClick={() => handleOpenTaskDetails(task)}>
                    <div className="task-card-title">{task.title}</div>
                    {task.description && <p className="task-card-desc">{task.description}</p>}
                    <div className="task-card-meta">
                      <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      {task.assignee && (
                        <div className="assignee-chip" title={`Assigned to ${task.assignee.name}`}>
                          <div className="assignee-avatar-sm">
                            {task.assignee.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                          </div>
                          <span>{task.assignee.name.split(' ')[0]}</span>
                        </div>
                      )}
                    </div>
                    {task.dueDate && (
                      <div className={`task-due ${new Date(task.dueDate) < new Date() ? 'overdue' : ''}`}>
                        <Calendar size={11} /> {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* IN PROGRESS column */}
            <div className="kanban-col">
              <div className="kanban-col-header">
                <h3 className="kanban-col-title">
                  <span className="kanban-dot" style={{ background: 'var(--clr-inprogress)' }} /> In Progress
                </h3>
                <span className="kanban-count">{inProgressTasks.length}</span>
              </div>
              <div className="kanban-col-body">
                {inProgressTasks.map(task => (
                  <div key={task.id} className="task-card" onClick={() => handleOpenTaskDetails(task)}>
                    <div className="task-card-title">{task.title}</div>
                    {task.description && <p className="task-card-desc">{task.description}</p>}
                    <div className="task-card-meta">
                      <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                      {task.assignee && (
                        <div className="assignee-chip" title={`Assigned to ${task.assignee.name}`}>
                          <div className="assignee-avatar-sm">
                            {task.assignee.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                          </div>
                          <span>{task.assignee.name.split(' ')[0]}</span>
                        </div>
                      )}
                    </div>
                    {task.dueDate && (
                      <div className={`task-due ${new Date(task.dueDate) < new Date() ? 'overdue' : ''}`}>
                        <Calendar size={11} /> {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* DONE column */}
            <div className="kanban-col">
              <div className="kanban-col-header">
                <h3 className="kanban-col-title">
                  <span className="kanban-dot" style={{ background: 'var(--clr-done)' }} /> Done
                </h3>
                <span className="kanban-count">{doneTasks.length}</span>
              </div>
              <div className="kanban-col-body">
                {doneTasks.map(task => (
                  <div key={task.id} className="task-card" onClick={() => handleOpenTaskDetails(task)}>
                    <div className="task-card-title" style={{ textDecoration: 'line-through', opacity: 0.7 }}>{task.title}</div>
                    {task.description && <p className="task-card-desc" style={{ opacity: 0.6 }}>{task.description}</p>}
                    <div className="task-card-meta">
                      <span className="badge badge-done">Completed</span>
                      {task.assignee && (
                        <div className="assignee-chip" title={`Assigned to ${task.assignee.name}`} style={{ opacity: 0.7 }}>
                          <div className="assignee-avatar-sm">
                            {task.assignee.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                          </div>
                          <span>{task.assignee.name.split(' ')[0]}</span>
                        </div>
                      )}
                    </div>
                    {task.dueDate && (
                      <div className="task-due" style={{ opacity: 0.6 }}>
                        <Calendar size={11} /> {new Date(task.dueDate).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

          </div>
        ) : (
          
          /* List View */
          <div className="card" style={{ padding: 0 }}>
            {tasks.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <h3>No tasks created</h3>
                <p>Add a new task to get this project moving!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {tasks.map((task) => {
                  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';
                  return (
                    <div
                      key={task.id}
                      onClick={() => handleOpenTaskDetails(task)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px 24px',
                        borderBottom: '1px solid var(--clr-border)',
                        cursor: 'pointer',
                        transition: 'background var(--transition)',
                      }}
                      className="list-task-item"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <span className={`badge badge-${task.status.toLowerCase().replace('_', '')}`} style={{ width: '92px', justifyContent: 'center' }}>
                          {task.status.replace('_', ' ')}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '14px', textDecoration: task.status === 'DONE' ? 'line-through' : 'none', opacity: task.status === 'DONE' ? 0.7 : 1 }}>{task.title}</div>
                          {task.description && <div style={{ fontSize: '12px', color: 'var(--clr-text-muted)', marginTop: '2px' }}>{task.description.slice(0, 60)}...</div>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                        
                        {task.assignee ? (
                          <div className="assignee-chip" style={{ background: 'var(--clr-surface-2)' }}>
                            <div className="assignee-avatar-sm">
                              {task.assignee.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2)}
                            </div>
                            <span style={{ fontSize: '11px' }}>{task.assignee.name}</span>
                          </div>
                        ) : (
                          <span style={{ fontSize: '11px', color: 'var(--clr-text-faint)' }}>Unassigned</span>
                        )}

                        {task.dueDate ? (
                          <span className={`task-due ${isOverdue ? 'overdue' : ''}`} style={{ fontSize: '12px' }}>
                            <Calendar size={12} /> {new Date(task.dueDate).toLocaleDateString()}
                          </span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--clr-text-faint)' }}>No Date</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CREATE TASK MODAL */}
      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Task</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label className="form-label" htmlFor="taskTitle">Task Title</label>
                <input
                  type="text"
                  id="taskTitle"
                  className="form-input"
                  placeholder="What needs to be done?"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="taskDesc">Description (Optional)</label>
                <textarea
                  id="taskDesc"
                  className="form-textarea"
                  placeholder="Add details about this task..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="taskPriority">Priority</label>
                  <select
                    id="taskPriority"
                    className="form-select"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="taskStatus">Initial Status</label>
                  <select
                    id="taskStatus"
                    className="form-select"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value)}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="taskDueDate">Due Date</label>
                  <input
                    type="date"
                    id="taskDueDate"
                    className="form-input"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="taskAssignee">Assignee</label>
                  <select
                    id="taskAssignee"
                    className="form-select"
                    value={taskAssigneeId}
                    onChange={(e) => setTaskAssigneeId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>
                        {m.user.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creatingTask}>
                  {creatingTask ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TASK DETAIL & EDIT MODAL */}
      {showDetailModal && selectedTask && (
        <div className="modal-overlay" onClick={() => setShowDetailModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Task Details</h2>
              <div style={{ display: 'flex', gap: '8px' }}>
                {(selectedTask.createdById === user.id || isProjectAdmin) && (
                  <button type="button" className="btn btn-danger btn-sm btn-icon" onClick={handleDeleteTask} title="Delete Task">
                    <Trash2 size={16} />
                  </button>
                )}
                <button className="btn btn-ghost btn-icon" onClick={() => setShowDetailModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <form onSubmit={handleUpdateTask}>
              <div className="form-group">
                <label className="form-label" htmlFor="editTitle">Task Title</label>
                <input
                  type="text"
                  id="editTitle"
                  className="form-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="editDesc">Description</label>
                <textarea
                  id="editDesc"
                  className="form-textarea"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="editPriority">Priority</label>
                  <select
                    id="editPriority"
                    className="form-select"
                    value={editPriority}
                    onChange={(e) => setEditPriority(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="editStatus">Status</label>
                  <select
                    id="editStatus"
                    className="form-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="DONE">Done</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="editDueDate">Due Date</label>
                  <input
                    type="date"
                    id="editDueDate"
                    className="form-input"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="editAssignee">Assignee</label>
                  <select
                    id="editAssignee"
                    className="form-select"
                    value={editAssigneeId}
                    onChange={(e) => setEditAssigneeId(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>
                        {m.user.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--clr-text-faint)' }}>
                <span>Created by: {selectedTask.createdBy?.name || 'Unknown'}</span>
                <span>Created: {new Date(selectedTask.createdAt).toLocaleDateString()}</span>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowDetailModal(false)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary" disabled={updatingTask}>
                  {updatingTask ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
