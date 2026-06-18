const STEPS = [
  { id: 'enhance',  label: 'Enhance',  icon: '⚡' },
  { id: 'colorize', label: 'Colorize', icon: '🎨' },
  { id: 'detect',   label: 'Detect',   icon: '🎯' },
];

export default function StepProgress({ currentStep }) {
  // currentStep: 0 = idle, 1 = enhancing, 2 = colorizing, 3 = detecting, 4 = done
  return (
    <div style={{ padding: '0 0 32px 0' }}>
      <div className="step-progress">
        {STEPS.map((step, idx) => {
          const stepNum = idx + 1;
          const isDone   = currentStep > stepNum;
          const isActive = currentStep === stepNum;

          return (
            <div key={step.id} className="step-item">
              <div className="step-wrapper">
                <div className={`step-circle ${isDone ? 'done' : isActive ? 'active' : ''}`}>
                  {isDone ? '✓' : step.icon}
                </div>
                <span className={`step-info ${isDone ? 'done' : isActive ? 'active' : ''}`}>
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div className={`step-line ${isDone ? 'done' : ''}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
