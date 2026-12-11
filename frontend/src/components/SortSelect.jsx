import { SORT_OPTIONS } from "../utils/sortOptions";
import "./SortSelect.css";
import PropTypes from "prop-types";

SortSelect.propTypes = { value: PropTypes.string.isRequired, onChange: PropTypes.func.isRequired };

export default function SortSelect({ value, onChange }) {
  return (
    <div className="sort-select">
      <label htmlFor="sort-select">Sort by</label>
      <select id="sort-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {SORT_OPTIONS.map((option) => (
          <option key={option.value || "default"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}