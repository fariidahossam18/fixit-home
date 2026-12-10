import React from 'react';
import { getStatusBadgeClass } from '../../utils/formatters';

function StatusBadge({ status }) {
  if (!status) return null;
  return <span className={getStatusBadgeClass(status)}>{status}</span>;
}

export default StatusBadge;