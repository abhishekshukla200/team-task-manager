import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="landing">
      <nav className="landing-nav">
        <div className="sidebar-logo" style={{ padding: 0, borderBottom: 'none' }}>
          <div className="sidebar-logo-icon">⚡</div>
          <span className="sidebar-logo-text">TaskFlow</span>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
        </div>
      </nav>

      <header className="landing-hero">
        <div className="hero-glow" />
        <div className="hero-badge">
          <span>⚡</span> Streamline Your Team Workflow
        </div>
        <h1 className="hero-title">
          Manage Projects. Track Tasks.<br />
          <span className="hero-gradient">Empower Your Team.</span>
        </h1>
        <p className="hero-subtitle">
          Collaborate seamlessly, assign tasks, and track project milestones in real-time. Experience a gorgeous, premium, role-based workflow manager designed to keep your team aligned and productive.
        </p>
        <div className="hero-actions">
          <Link to="/register" className="btn btn-primary btn-lg">Get Started Free</Link>
          <Link to="/login" className="btn btn-secondary btn-lg">Sign In to Workspace</Link>
        </div>
      </header>

      <section className="features-section">
        <h2 className="features-title">Everything you need to ship faster</h2>
        <p className="features-subtitle">Powerful features packed into a simple, beautiful interface.</p>
        
        <div className="features-grid">
          <div className="card card-hoverable">
            <div style={{ fontSize: '32px', marginBottom: '16px' }}>📊</div>
            <h3 className="card-title" style={{ fontSize: '18px', marginBottom: '8px' }}>Visual Dashboard</h3>
            <p style={{ color: 'var(--clr-text-muted)', fontSize: '14px' }}>
              Get a bird's-eye view of your tasks, progress breakdown, and immediately identify overdue milestones.
            </p>
          </div>

          <div className="card card-hoverable">
            <div style={{ fontSize: '32px', marginBottom: '16px' }}>📋</div>
            <h3 className="card-title" style={{ fontSize: '18px', marginBottom: '8px' }}>Kanban Tracking</h3>
            <p style={{ color: 'var(--clr-text-muted)', fontSize: '14px' }}>
              Move tasks smoothly between Todo, In Progress, and Done. Set priorities, due dates, and update statuses dynamically.
            </p>
          </div>

          <div className="card card-hoverable">
            <div style={{ fontSize: '32px', marginBottom: '16px' }}>👥</div>
            <h3 className="card-title" style={{ fontSize: '18px', marginBottom: '8px' }}>Team Management</h3>
            <p style={{ color: 'var(--clr-text-muted)', fontSize: '14px' }}>
              Invite team members, assign owners, and manage permissions with advanced role-based access control (Admin/Member).
            </p>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--clr-border)', padding: '40px 20px', textAlign: 'center', color: 'var(--clr-text-faint)', fontSize: '13px' }}>
        <p>&copy; {new Date().getFullYear()} TaskFlow Inc. All rights reserved. Crafted for visual excellence.</p>
      </footer>
    </div>
  );
}
