import { useMemo } from 'react';
import { useAppDispatch, useAppState } from '../context/AppProvider.jsx';
import EvidenceCard from './EvidenceCard.jsx';
import Pagination from './Pagination.jsx';

export default function EvidenceGrid() {
  const { evidenceList, filterTag, currentPage, pageSize } = useAppState();
  const dispatch = useAppDispatch();

  const filteredItems = useMemo(() => {
    if (filterTag === 'all') {
      return evidenceList;
    }

    return evidenceList.filter((item) => {
      const tags = [item.tag, item.playerTag, item.stage];
      if (Array.isArray(item.tags)) {
        tags.push(...item.tags);
      }

      return tags.includes(filterTag);
    });
  }, [evidenceList, filterTag]);

  const totalPages = Math.ceil(filteredItems.length / pageSize);
  const page = totalPages === 0 ? 1 : Math.min(Math.max(currentPage, 1), totalPages);
  const visibleItems = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [filteredItems, page, pageSize]);

  return (
    <section className="evidence-section" aria-label="Evidence">
      {visibleItems.length > 0 ? (
        <div className="evidence-grid">
          {visibleItems.map((item) => (
            <EvidenceCard key={item._id} item={item} />
          ))}
        </div>
      ) : (
        <p>{filterTag === 'all' ? 'No evidence available.' : 'No evidence matches this filter.'}</p>
      )}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        onPageChange={(nextPage) => dispatch({ type: 'SET_PAGE', payload: nextPage })}
      />
    </section>
  );
}
