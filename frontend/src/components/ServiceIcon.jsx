import {
  FaBolt,
  FaBroom,
  FaHammer,
  FaPaintRoller,
  FaShieldAlt,
  FaSnowflake,
  FaUtensils,
  FaWrench,
} from 'react-icons/fa';

const CATEGORY_ICONS = {
  Plumbing: FaWrench,
  'Electrical Work': FaBolt,
  Painting: FaPaintRoller,
  'Home Cleaning': FaBroom,
  Carpentry: FaHammer,
  'AC & Appliance Repair': FaSnowflake,
  'Home Cooking': FaUtensils,
  'Pest Control': FaShieldAlt,
};

function ServiceIcon({ category, size = 20 }) {
  const Icon = CATEGORY_ICONS[category] || FaWrench;
  return <Icon size={size} aria-hidden="true" />;
}

export default ServiceIcon;
