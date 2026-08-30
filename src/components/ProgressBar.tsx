export default function ProgressBar({
  percent,
  done,
  total,
}: {
  percent: number;
  done: number;
  total: number;
}) {
  return (
    <div className="progress">
      <div className="progress-head">
        <span>
          {done}/{total} étapes
        </span>
        <span>{percent} %</span>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progression : ${percent} pour cent, ${done} étapes sur ${total}`}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
