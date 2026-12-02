import { heuristicInfo, WEIGHTS } from '../../solver/algorithms';
import type { Heuristic, SearchOptions as Options } from '../../solver/protocol';

/** Heuristic and Weighted A* weight pickers, shared by the comparison and the benchmark. */
export function SearchOptions({ options, onChange, disabled = false }: {
  options: Options;
  onChange(patch: Partial<Options>): void;
  disabled?: boolean;
}) {
  return (
    <div className="search-options" role="group" aria-label="Search settings">
      <label className="search-speed">Heuristic
        <select value={options.heuristic} disabled={disabled}
          onChange={(event) => onChange({ heuristic: event.target.value as Heuristic })}>
          {(Object.keys(heuristicInfo) as Heuristic[]).map((id) => (
            <option key={id} value={id}>{heuristicInfo[id].name}</option>
          ))}
        </select>
      </label>
      <label className="search-speed">Weight for Weighted A*
        <select value={options.weight} disabled={disabled}
          onChange={(event) => onChange({ weight: Number(event.target.value) })}>
          {WEIGHTS.map((weight) => <option key={weight} value={weight}>w = {weight}</option>)}
        </select>
      </label>
    </div>
  );
}
