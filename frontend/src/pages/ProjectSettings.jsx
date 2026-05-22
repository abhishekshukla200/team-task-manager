import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { projectsAPI } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, UserPlus, Trash2, Shield, X, Save, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ProjectSettings() {
  const { id: projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);

  // Edit Project states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [updating, setUpdating] = useState(false);

  // Invite states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [inviting, setInviting] = useState(false);

  // Member action states
  const [updatingMember, setUpdatingMember] = useState(null); // stores member ID being updated

  const fetchProjectSettings = async () => {
    try {
      setLoading(true);
      const res = await projectsAPI.get(projectId);
      setProject(res.data.project);
      setName(res.data.project.name);
      setDescription(res.data.project.description || '');
    } catch (err) {
      toast.error('Failed to load settings');
      navigate(`/projects/${projectId}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectSettings();
  }, [projectId]);

  const handleUpdateInfo = async (e) => {
    e.preventDefault();
    if (!name.trim()) return toast.error('Project name cannot be empty');

    try {
      setUpdating(true);
      await projectsAPI.update(projectId, { name, description });
      toast.success('Project details updated!');
      fetchProjectSettings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update project details');
    } finally {
      setUpdating(false);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return toast.error('Email is required');

    try {
      setInviting(true);
      await projectsAPI.addMember(projectId, {
        email: inviteEmail,
        role: inviteRole
      });
      toast.success('Team member added successfully!');
      setInviteEmail('');
      setInviteRole('MEMBER');
      fetchProjectSettings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add member');
    } finally {
      setInviting(false);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      setUpdatingMember(userId);
      await projectsAPI.updateMemberRole(projectId, userId, { role: newRole });
      toast.success('Member role updated!');
      fetchProjectSettings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to change role');
    } finally {
      setUpdatingMember(null);
    }
  };

  const handleRemoveMember = async (userId, memberName) => {
    if (!window.confirm(`Are you sure you want to remove ${memberName} from this project?`)) return;

    try {
      setUpdatingMember(userId);
      await projectsAPI.removeMember(projectId, userId);
      toast.success('Member removed successfully');
      fetchProjectSettings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to remove member');
    } finally {
      setUpdatingMember(null);
    }
  };

  const handleDeleteProject = async () => {
    const confirmation = window.confirm(
      '⚠️ WARNING: Are you absolutely sure you want to delete this project? This will permanently delete the project and all of its tasks. This action cannot be undone!'
    );
    if (!confirmation) return;

    try {
      setUpdating(true);
      await projectsAPI.delete(projectId);
      toast.success('Project deleted successfully');
      navigate('/projects');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete project');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span style={{ color: 'var(--clr-text-muted)', fontSize: 14 }}>Loading settings...</span>
      </div>
    );
  }

  const isOwner = project.ownerId === user.id;
  const isProjectAdmin = isOwner || project.members.some(
    (m) => m.userId === user.id && m.role === 'ADMIN'
  );

  if (!isProjectAdmin) {
    return (
      <div className="page-wrapper" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <AlertTriangle size={48} style={{ color: 'var(--clr-warning)', marginBottom: '16px' }} />
        <h3>Access Denied</h3>
        <p style={{ color: 'var(--clr-text-muted)' }}>You must be a project administrator or owner to view settings.</p>
        <Link to={`/projects/${projectId}`} className="btn btn-primary" style={{ marginTop: '20px' }}>
          Back to Project Workspace
        </Link>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to={`/projects/${projectId}`} className="btn btn-ghost btn-icon" title="Back to workspace">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="topbar-title">Project Settings</h1>
            <span style={{ color: 'var(--clr-text-muted)', fontSize: '12px' }}>
              Manage team members, roles, and project configurations
            </span>
          </div>
        </div>
      </header>

      <div className="page-wrapper">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', alignItems: 'start' }}>
          
          {/* Left Column: Edit Project & Member List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Edit Project Info Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Project Details</h3>
              </div>
              <form onSubmit={handleUpdateInfo}>
                <div className="form-group">
                  <label className="form-label" htmlFor="projName">Project Name</label>
                  <input
                    type="text"
                    id="projName"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="projDesc">Description</label>
                  <textarea
                    id="projDesc"
                    className="form-textarea"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <button type="submit" className="btn btn-primary" disabled={updating} style={{ marginTop: '8px' }}>
                  <Save size={14} /> Save Details
                </button>
              </form>
            </div>

            {/* Member List Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">Team Members</h3>
                <span className="badge badge-admin">{project.members.length} Members</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {project.members.map((m) => {
                  const initials = m.user.name.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2);
                  const isSelf = m.userId === user.id;
                  const isProjOwner = project.ownerId === m.userId;
                  const isUpdating = updatingMember === m.userId;

                  return (
                    <div
                      key={m.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--clr-bg-3)',
                        border: '1px solid var(--clr-border)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="user-avatar">{initials}</div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                            {m.user.name} {isSelf && <span style={{ color: 'var(--clr-text-faint)', fontWeight: 400 }}>(You)</span>}
                          </div>
                          <div style={{ fontSize: '11px', color: 'var(--clr-text-muted)' }}>{m.user.email}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {isProjOwner ? (
                          <span className="badge badge-admin" style={{ fontSize: '9px' }}>Owner</span>
                        ) : (
                          <>
                            {/* Role Dropdown */}
                            <select
                              className="form-select"
                              style={{ width: '100px', padding: '4px 24px 4px 8px', fontSize: '11px', height: '28px', backgroundPosition: 'right 6px center' }}
                              value={m.role}
                              onChange={(e) => handleRoleChange(m.userId, e.target.value)}
                              disabled={isUpdating || isSelf || !isOwner}
                            >
                              <option value="MEMBER">Member</option>
                              <option value="ADMIN">Admin</option>
                            </select>

                            {/* Remove button */}
                            {(!isSelf && (isOwner || m.role !== 'ADMIN')) && (
                              <button
                                className="btn btn-danger btn-sm btn-icon"
                                style={{ width: '28px', height: '28px' }}
                                onClick={() => handleRemoveMember(m.userId, m.user.name)}
                                disabled={isUpdating}
                                title="Remove member"
                              >
                                <X size={13} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Column: Invite Member & Danger Zone */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Add/Invite Member Card */}
            <div className="card">
              <div className="card-header">
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <UserPlus size={18} /> Invite Member
                </h3>
              </div>
              <form onSubmit={handleInvite}>
                <div className="form-group">
                  <label className="form-label" htmlFor="inviteEmail">Email Address</label>
                  <input
                    type="email"
                    id="inviteEmail"
                    className="form-input"
                    placeholder="teammate@example.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                  <div className="form-hint">Must be a registered user on the platform.</div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="inviteRole">Project Role</label>
                  <select
                    id="inviteRole"
                    className="form-select"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                  >
                    <option value="MEMBER">Member (Read & Edit Tasks)</option>
                    <option value="ADMIN">Admin (Full Control)</option>
                  </select>
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={inviting}>
                  {inviting ? 'Inviting...' : 'Add to Project'}
                </button>
              </form>
            </div>

            {/* Danger Zone Card */}
            {isOwner && (
              <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.3)' }}>
                <div className="card-header">
                  <h3 className="card-title" style={{ color: 'var(--clr-danger)' }}>Danger Zone</h3>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--clr-text-muted)', marginBottom: '20px' }}>
                  Permanently delete this project, all tasks, and revoke member access. This action is irreversible.
                </p>
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={handleDeleteProject}
                  disabled={updating}
                >
                  <Trash2 size={14} /> Delete Project
                </button>
              </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
