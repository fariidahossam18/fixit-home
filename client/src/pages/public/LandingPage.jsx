import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SERVICE_CATEGORIES } from '../../constants/enums';
import { getTechnicians } from '../../services/technicianService';
import TechnicianCard from '../../components/technicians/TechnicianCard';
import LoadingState from '../../components/common/LoadingState';

const CATEGORY_DESCRIPTIONS = {
  Plumbing: 'Leaks, pipes, faucets, drains, and water heaters.',
  Electrical: 'Wiring, circuit breakers, outlets, lighting, and panels.',
  'AC Repair': 'Split & central AC servicing, refrigerant checks, and repairs.',
  Carpentry: 'Doors, cabinets, shelves, wood trims, and fixtures.',
  Painting: 'Interior & exterior walls, touch-ups, and clean finishes.',
  'Appliance Repair': 'Washing machines, refrigerators, ovens, and dishwashers.',
};

function LandingPage() {
  const [featuredTechs, setFeaturedTechs] = useState([]);
  const [loadingTechs, setLoadingTechs] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadFeatured() {
      try {
        const res = await getTechnicians({ sort: 'rating_desc', limit: 3 });
        const list = Array.isArray(res)
          ? res
          : (res && (res.technicians || res.data)) || [];
        if (active) {
          setFeaturedTechs(list.slice(0, 3));
        }
      } catch (err) {
        if (active) {
          setFeaturedTechs([]);
        }
      } finally {
        if (active) {
          setLoadingTechs(false);
        }
      }
    }

    loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-tag">FixIt Home Services</span>
          <h1 className="hero-title">
            Fast, Reliable Home Repairs by Trusted Technicians
          </h1>
          <p className="hero-subtitle">
            Post your repair job, compare transparent quotes with clear visit fees and timelines,
            and book qualified local professionals.
          </p>
          <div className="hero-actions">
            <Link to="/technicians" className="btn btn-primary">
              Browse Technicians
            </Link>
            <Link to="/register" className="btn btn-accent">
              Get Started
            </Link>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-header">
          <h2 className="section-title">Service Categories</h2>
          <Link to="/technicians">View all technicians</Link>
        </div>

        <div className="grid-3">
          {SERVICE_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/technicians?category=${encodeURIComponent(category)}`}
              className="card category-card"
            >
              <h3 className="category-title">{category}</h3>
              <p className="category-desc">{CATEGORY_DESCRIPTIONS[category]}</p>
              <span className="category-link-text">Find {category} pros</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section-block">
        <h2 className="section-title">How FixIt Home Works</h2>
        <div className="grid-3">
          <div className="card step-card">
            <span className="step-number">1</span>
            <h3>Describe Your Issue</h3>
            <p className="page-subtitle">
              Choose a category, area, preferred date, time window, and optional photos.
            </p>
          </div>
          <div className="card step-card">
            <span className="step-number">2</span>
            <h3>Compare Quotes</h3>
            <p className="page-subtitle">
              Review transparent prices, estimated hours, visit dates, and notes from technicians.
            </p>
          </div>
          <div className="card step-card">
            <span className="step-number">3</span>
            <h3>Complete & Review</h3>
            <p className="page-subtitle">
              Accept the right quote, get the repair done, mark completed, and leave a rating.
            </p>
          </div>
        </div>
      </section>

      <section className="section-block">
        <div className="section-header">
          <h2 className="section-title">Top-Rated Technicians</h2>
          <Link to="/technicians">Explore directory</Link>
        </div>

        {loadingTechs ? (
          <LoadingState message="Loading featured technicians..." />
        ) : featuredTechs.length > 0 ? (
          <div className="grid-3">
            {featuredTechs.map((tech) => (
              <TechnicianCard key={tech._id || tech.id} technician={tech} />
            ))}
          </div>
        ) : (
          <div className="card">
            <p className="page-subtitle" style={{ margin: 0 }}>
              Technicians will appear here once connected to your backend API.{' '}
              <Link to="/technicians">Open the Technicians Directory</Link> to test filters.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export default LandingPage;