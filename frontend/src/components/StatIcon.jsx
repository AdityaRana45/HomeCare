import {
  FiClock,
  FiHome,
  FiLock,
  FiTool,
  FiUserPlus,
  FiUsers,
} from 'react-icons/fi';

function StatIcon({ type }) {
  if (type === 'account') {
    return <FiUserPlus className="stat-svg icon-breathe" aria-hidden="true" />;
  }

  if (type === 'lock') {
    return <FiLock className="stat-svg icon-breathe" aria-hidden="true" />;
  }

  if (type === 'total') {
    return <FiUsers className="stat-svg icon-breathe" aria-hidden="true" />;
  }

  if (type === 'customers') {
    return <FiHome className="stat-svg icon-breathe" aria-hidden="true" />;
  }

  if (type === 'workers') {
    return <FiTool className="stat-svg icon-wrench" aria-hidden="true" />;
  }

  return <FiClock className="stat-svg icon-breathe" aria-hidden="true" />;
}

export default StatIcon;
