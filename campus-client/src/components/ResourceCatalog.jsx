import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';

const TYPE_ICONS = { ROOM: '🏢', LAB: '🔬', COURT: '🏀', EQUIPMENT: '🔧' };
const TYPES = ['ALL', 'ROOM', 'LAB', 'COURT', 'EQUIPMENT'];

export default function ResourceCatalog() {
    const [resources, setResources] = useState([]);
    const [filter, setFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchResources();
    }, [filter]);

    const fetchResources = async () => {
        setLoading(true);
        try {
            const params = {};
            if (filter !== 'ALL') params.type = filter;
            if (search.trim()) params.search = search.trim();
            const res = await api.get('/resources', { params });
            setResources(res.data.data);
        } catch {
            setResources([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        fetchResources();
    };

    return (
        <div className="catalog-page">
            <div className="catalog-header">
                <h1>Campus Facilities</h1>
                <p>Browse and book rooms, labs, courts, and equipment</p>
            </div>

            <form className="catalog-search" onSubmit={handleSearch}>
                <input
                    type="text"
                    placeholder="Search facilities..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />
                <button type="submit" className="btn-primary">Search</button>
            </form>

            <div className="filter-bar">
                {TYPES.map(t => (
                    <button
                        key={t}
                        className={`filter-btn ${filter === t ? 'active' : ''}`}
                        onClick={() => setFilter(t)}
                    >
                        {t !== 'ALL' && TYPE_ICONS[t]} {t}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="loading-spinner">Loading facilities...</div>
            ) : resources.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-icon">📭</div>
                    <p>No facilities found matching your criteria</p>
                </div>
            ) : (
                <div className="resource-grid">
                    {resources.map(r => (
                        <Link to={`/resource/${r.id}`} key={r.id} className="resource-card">
                            <div className="card-image-wrapper">
                                <img src={r.photoUrl || `https://picsum.photos/seed/res${r.id}/600/400`} alt={r.name} className="card-image" />
                                <span className="card-type-badge">{TYPE_ICONS[r.type] || '📋'} {r.type}</span>
                                {r.requiresApproval && <span className="card-approval-badge">Approval Required</span>}
                            </div>
                            <div className="card-content">
                                <h3>{r.name}</h3>
                                <p className="card-location">📍 {r.location || 'Campus'}</p>
                                <p className="card-capacity">👥 Capacity: {r.capacity}</p>
                                <p className="card-desc">{r.description}</p>
                                <button className="btn-primary btn-book">View & Book →</button>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}
