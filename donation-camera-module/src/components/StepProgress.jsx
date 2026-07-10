import { Check } from "lucide-react";
import "./StepProgress.css";

const STEPS = ["Capture", "Review", "Match", "Schedule", "Confirm"];

/**
 * StepProgress - brand header + progress through the donor flow.
 * currentIndex is 0-based (0 = Capture, 4 = Confirm).
 */
export default function StepProgress({ currentIndex }) {
  return (
    <div className="step-progress">
      <div className="step-progress__brand-row">
        <span className="step-progress__logo">Regive</span>
        <span className="step-progress__counter">
          STEP {currentIndex + 1} OF {STEPS.length}
        </span>
      </div>
      <div className="step-progress__track">
        {STEPS.map((label, i) => (
          <div className="step-progress__item" key={label}>
            <span
              className={`step-progress__dot ${
                i < currentIndex ? "step-progress__dot--done" : i === currentIndex ? "step-progress__dot--current" : ""
              }`}
            >
              {i < currentIndex ? <Check size={11} strokeWidth={3} /> : i + 1}
            </span>
            <span className={`step-progress__label ${i === currentIndex ? "step-progress__label--active" : ""}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span className="step-progress__connector">
                <span
                  className={`step-progress__connector-fill ${
                    i < currentIndex ? "step-progress__connector-fill--filled" : ""
                  }`}
                />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
