import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { tasksAPI } from '../lib/api';
import { CheckSquare, AlertCircle, Clock, Plus, BarChart } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [data, setData] = useState({
    assignedTasks: [],
    createdTasksCount: 0,
    overdueTasks: [],
    statusBreakdown: []
  });
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await tasksAPI.dashboard();
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span style={{ color: 'var(--clr-text-muted)', fontSize: 14 }}>Loading dashboard...</span>
      </div>
    );
  }

  // Get status breakdown counts
  const getStatusCount = (statusName) => {
    const found = data.statusBreakdown.find(b => b.status === statusName);
    return found ? found._count.status : 0;
  };

  const todoCount = getStatusCount('TODO');
  const inProgressCount = getStatusCount('IN_PROGRESS');
  const doneCount = getStatusCount('DONE');
  const overdueCount = data.overdueTasks.length;

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <h1 className="topbar-title">Dashboard</h1>
        <div className="topbar-actions">
          <Link to="/projects" className="btn btn-primary btn-sm">
            <Plus size={16} /> New Project
          </Link>
        </div>
      </header>

      <div className="page-wrapper">
        {/* Statistics Widgets */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--clr-todo-bg)', color: 'var(--clr-todo)' }}>
              <Clock size={20} />
            </div>
            <div className="stat-info">
              <div className="stat-value">{todoCount}</div>
              <div className="stat-label">To Do</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--clr-inprogress-bg)', color: 'var(--clr-inprogress)' }}>
              <BarChart size={20} />
            </div>
            <div className="stat-info">
              <div className="stat-value">{inProgressCount}</div>
              <div className="stat-label">In Progress</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--clr-done-bg)', color: 'var(--clr-done)' }}>
              <CheckSquare size={20} />
            </div>
            <div className="stat-info">
              <div className="stat-value">{doneCount}</div>
              <div className="stat-label">Completed</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ background: overdueCount > 0 ? 'var(--clr-danger-bg)' : 'rgba(148,163,184,0.1)', color: overdueCount > 0 ? 'var(--clr-danger)' : 'var(--clr-text-muted)' }}>
              <AlertCircle size={20} />
            </div>
            <div className="stat-info">
              <div className="stat-value" style={{ color: overdueCount > 0 ? 'var(--clr-danger)' : 'inherit' }}>{overdueCount}</div>
              <div className="stat-label">Overdue Tasks</div>
            </div>
          </div>
        </div>

        {/* Dashboard Sections Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', alignItems: 'start' }}>
          
          {/* Overdue Panel */}
          {overdueCount > 0 && (
            <div className="card" style={{ borderColor: 'var(--clr-danger)' }}>
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--clr-danger)' }}>
                  <AlertCircle size={18} /> Overdue Warnings
                </h3>
                <span className="badge badge-high">{overdueCount} Critical</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {data.overdueTasks.map(task => (
                  <Link to={`/projects/${task.projectId}`} key={task.id} className="task-card" style={{ borderLeft: '3px solid var(--clr-danger)' }}>
                    <div className="task-card-title">{task.title}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginTop: '8px' }}>
                      <span style={{ color: 'var(--clr-text-muted)' }}>Project: {task.project?.name}</span>
                      <span className="task-due overdue" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: 0 }}>
                        <Clock size={11} /> Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No date'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Assigned Tasks */}
          <div className="card" style={{ gridColumn: overdueCount > 0 ? 'auto' : 'span 2' }}>
            <div className="card-header">
              <h3 className="card-title">Recent Tasks Assigned to Me</h3>
              <span className="badge badge-admin">{data.assignedTasks.length} Total</span>
            </div>

            {data.assignedTasks.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 0' }}>
                <div className="empty-state-icon">🎉</div>
                <h3>All caught up!</h3>
                <p>No tasks assigned to you right now. Create a new task or enjoy your day!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {data.assignedTasks.map(task => {
                  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';
                  return (
                    <Link to={`/projects/${task.projectId}`} key={task.id} className="task-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                      <div>
                        <div className="task-card-title" style={{ marginBottom: '4px' }}>{task.title}</div>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <span className={`badge badge-${task.status.toLowerCase().replace('_', '')}`}>{task.status.replace('_', ' ')}</span>
                          <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority} Priority</span>
                          <span style={{ color: 'var(--clr-text-muted)', fontSize: '12px' }}>{task.project?.name}</span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        {task.dueDate && (
                          <div className={`task-due ${isOverdue ? 'overdue' : ''}`}>
                            <Clock size={12} /> {new Date(task.dueDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
