import React from 'react';

function EmptyState({ title = 'Nothing here yet', description = '', action = null }) {
  return (
    <div className="state-box">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div style={{ marginTop: '14px' }}>{action}</div>}
    </div>
  );
}

export default EmptyState;