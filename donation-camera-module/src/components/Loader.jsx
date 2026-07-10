import "./Loader.css";

/**
 * Loader - replaces the plain spinner with a gradient ring + pulsing icon,
 * used for the "detecting" and "matching" wait screens.
 */
export default function Loader({ icon: Icon, text, subtext }) {
  return (
    <div className="loader screen-enter">
      <div className="loader__ring-wrap">
        <div className="loader__ring" />
        {Icon && (
          <div className="loader__icon">
            <Icon size={26} strokeWidth={2} />
          </div>
        )}
      </div>
      <p className="loader__text">
        {text}
        {subtext && <span className="loader__subtext">{subtext}</span>}
      </p>
    </div>
  );
}
