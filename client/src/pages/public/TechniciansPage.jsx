import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getTechnicians } from '../../services/technicianService';
import TechnicianFilters from '../../components/technicians/TechnicianFilters';
import TechnicianCard from '../../components/technicians/TechnicianCard';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import AlertBanner from '../../components/common/AlertBanner';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  area: '',
  sort: 'rating_desc',
  verifiedOnly: false,
};

function TechniciansPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState(() => ({
    ...INITIAL_FILTERS,
    category: searchParams.get('category') || '',
    area: searchParams.get('area') || '',
  }));

  const [technicians, setTechnicians] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const urlCategory = searchParams.get('category') || '';
    const urlArea = searchParams.get('area') || '';
    setFilters((prev) => {
      if (prev.category === urlCategory && prev.area === urlArea) return prev;
      return { ...prev, category: urlCategory, area: urlArea };
    });
  }, [searchParams]);

  useEffect(() => {
    let active = true;

    async function fetchTechnicians() {
      setIsLoading(true);
      setErrorMessage('');

      try {
        const params = {};
        if (filters.search.trim()) params.search = filters.search.trim();
        if (filters.category) params.category = filters.category;
        if (filters.area) params.area = filters.area;
        if (filters.sort) params.sort = filters.sort;
        if (filters.verifiedOnly) params.verified = 'true';

        const response = await getTechnicians(params);
        const list = Array.isArray(response)
          ? response
          : (response && (response.technicians || response.data)) || [];

        if (active) {
          setTechnicians(list);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(
            err.message || 'Unable to load technicians from the server.'
          );
          setTechnicians([]);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    fetchTechnicians();
    return () => {
      active = false;
    };
  }, [filters.search, filters.category, filters.area, filters.sort, filters.verifiedOnly]);

  const handleFilterChange = (nextFilters) => {
    setFilters(nextFilters);
    const nextParams = {};
    if (nextFilters.category) nextParams.category = nextFilters.category;
    if (nextFilters.area) nextParams.area = nextFilters.area;
    setSearchParams(nextParams, { replace: true });
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
    setSearchParams({}, { replace: true });
  };

  // Client-side fallback filtering/sorting so the UI remains responsive even before backend query params are wired
  const visibleTechnicians = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    const filtered = technicians.filter((tech) => {
      if (tech && tech.isActive === false) return false;
      if (filters.verifiedOnly && !tech.isVerified) return false;
      if (filters.category && tech.category !== filters.category) return false;

      if (filters.area) {
        const areas = Array.isArray(tech.serviceAreas) ? tech.serviceAreas : [];
        const matchesArea = areas.some(
          (a) => String(a).toLowerCase() === filters.area.toLowerCase()
        );
        if (!matchesArea) return false;
      }

      if (query) {
        const nameMatch = (tech.name || '').toLowerCase().includes(query);
        const bioMatch = (tech.bio || '').toLowerCase().includes(query);
        const catMatch = (tech.category || '').toLowerCase().includes(query);
        if (!nameMatch && !bioMatch && !catMatch) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (filters.sort === 'fee_asc') {
      sorted.sort((a, b) => Number(a.visitFee || 0) - Number(b.visitFee || 0));
    } else if (filters.sort === 'exp_desc') {
      sorted.sort(
        (a, b) => Number(b.yearsOfExperience || 0) - Number(a.yearsOfExperience || 0)
      );
    } else {
      sorted.sort(
        (a, b) => Number(b.ratingAverage || 0) - Number(a.ratingAverage || 0)
      );
    }

    return sorted;
  }, [technicians, filters]);

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">Browse Technicians</h1>
          <p className="page-subtitle">
            Filter by category and service area, compare visit fees, and sort by rating.
          </p>
        </div>
      </div>

      <TechnicianFilters
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      <AlertBanner type="error" message={errorMessage} />

      {isLoading ? (
        <LoadingState message="Loading technicians..." />
      ) : visibleTechnicians.length === 0 ? (
        <EmptyState
          title="No matching technicians found"
          description="Try clearing or adjusting your search, category, or service area filters."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetFilters}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid-3">
          {visibleTechnicians.map((tech) => (
            <TechnicianCard key={tech._id || tech.id} technician={tech} />
          ))}
        </div>
      )}
    </section>
  );
}

export default TechniciansPage;