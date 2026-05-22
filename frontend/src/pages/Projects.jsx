import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectsAPI } from '../lib/api';
import { Plus, X, Users, ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const res = await projectsAPI.list();
      setProjects(res.data.projects);
    } catch (err) {
      toast.error('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Project name is required');

    try {
      setCreating(true);
      const res = await projectsAPI.create({ name, description });
      toast.success('Project created successfully!');
      setShowModal(false);
      setName('');
      setDescription('');
      
      // Navigate straight to the project details
      navigate(`/projects/${res.data.project.id}`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span style={{ color: 'var(--clr-text-muted)', fontSize: 14 }}>Loading projects...</span>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <h1 className="topbar-title">Projects</h1>
        <div className="topbar-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Create Project
          </button>
        </div>
      </header>

      <div className="page-wrapper">
        {projects.length === 0 ? (
          <div className="empty-state" style={{ marginTop: '40px' }}>
            <div className="empty-state-icon">📁</div>
            <h3>No projects found</h3>
            <p>You aren't a member of any projects yet. Create a new one to start tracking tasks with your team!</p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)} style={{ margin: '0 auto' }}>
              <Plus size={16} /> Create First Project
            </button>
          </div>
        ) : (
          <div className="projects-grid">
            {projects.map((project) => {
              const taskCount = project._count?.tasks || 0;
              const members = project.members || [];
              const ownerInitials = project.owner?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'O';
              
              return (
                <div
                  key={project.id}
                  className="project-card"
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <h3 className="project-card-name">{project.name}</h3>
                    <span className="badge badge-member" style={{ fontSize: '10px' }}>
                      Owner: {project.owner?.name?.split(' ')[0]}
                    </span>
                  </div>
                  
                  <p className="project-card-desc">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="project-meta">
                    <div style={{ display: 'flex', gap: '14px', color: 'var(--clr-text-muted)', fontSize: '13px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <ClipboardList size={14} /> {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={14} /> {members.length} {members.length === 1 ? 'member' : 'members'}
                      </span>
                    </div>

                    <div className="member-stack">
                      {members.slice(0, 4).map((m) => {
                        const init = m.user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
                        return (
                          <div
                            key={m.id}
                            className="user-avatar"
                            title={`${m.user?.name} (${m.role})`}
                          >
                            {init}
                          </div>
                        );
                      })}
                      {members.length > 4 && (
                        <div className="user-avatar" style={{ background: 'var(--clr-surface-2)', color: 'var(--clr-text-muted)' }}>
                          +{members.length - 4}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Create New Project</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="form-label" htmlFor="projName">Project Name</label>
                <input
                  type="text"
                  id="projName"
                  className="form-input"
                  placeholder="e.g. Website Redesign"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="projDesc">Description (Optional)</label>
                <textarea
                  id="projDesc"
                  className="form-textarea"
                  placeholder="Write a brief overview of this project..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
