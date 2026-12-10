import React from 'react';

function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <p>{message}</p>
    </div>
  );
}

export default LoadingState;