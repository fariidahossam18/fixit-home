import React from 'react';
import { SERVICE_CATEGORIES, COMMON_AREAS } from '../../constants/enums';

function TechnicianFilters({ filters, onChange, onReset }) {
  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    onChange({
      ...filters,
      [name]: value,
    });
  };

  return (
    <section className="card filter-bar" aria-label="Filter technicians">
      <div className="filter-grid">
        <div className="form-group filter-group">
          <label htmlFor="tech-search" className="form-label">
            Search
          </label>
          <input
            id="tech-search"
            name="search"
            type="text"
            className="form-control"
            placeholder="Search by name or specialty..."
            value={filters.search}
            onChange={handleFieldChange}
          />
        </div>

        <div className="form-group filter-group">
          <label htmlFor="tech-category" className="form-label">
            Service Category
          </label>
          <select
            id="tech-category"
            name="category"
            className="form-control"
            value={filters.category}
            onChange={handleFieldChange}
          >
            <option value="">All Categories</option>
            {SERVICE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group filter-group">
          <label htmlFor="tech-area" className="form-label">
            Service Area
          </label>
          <select
            id="tech-area"
            name="area"
            className="form-control"
            value={filters.area}
            onChange={handleFieldChange}
          >
            <option value="">All Areas</option>
            {COMMON_AREAS.map((areaName) => (
              <option key={areaName} value={areaName}>
                {areaName}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group filter-group">
          <label htmlFor="tech-sort" className="form-label">
            Sort By
          </label>
          <select
            id="tech-sort"
            name="sort"
            className="form-control"
            value={filters.sort}
            onChange={handleFieldChange}
          >
            <option value="rating_desc">Highest Rating</option>
            <option value="fee_asc">Lowest Visit Fee</option>
            <option value="exp_desc">Most Experience</option>
          </select>
        </div>
      </div>

      <div className="filter-actions">
        <label className="checkbox-inline">
          <input
            type="checkbox"
            name="verifiedOnly"
            checked={Boolean(filters.verifiedOnly)}
            onChange={(e) =>
              onChange({
                ...filters,
                verifiedOnly: e.target.checked,
              })
            }
          />
          <span>Verified technicians only</span>
        </label>

        <button type="button" className="btn btn-outline" onClick={onReset}>
          Reset Filters
        </button>
      </div>
    </section>
  );
}

export default TechnicianFilters;