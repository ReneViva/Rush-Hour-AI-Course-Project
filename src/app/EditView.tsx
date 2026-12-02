import { Board as PuzzleBoard } from '../components/Board';
import { Editor } from '../components/Editor';
import type { usePuzzleEditor } from '../hooks/usePuzzleEditor';
import type { Board } from '../lib/model';

type EditViewProps = {
  editor: ReturnType<typeof usePuzzleEditor>;
  draft: Board;
  onDone(): void;
  onCancel(): void;
  onChooseCell(): void;
};

/** The board editor: place, move, rotate and resize vehicles, then play the result. */
export function EditView({ editor, draft, onDone, onCancel, onChooseCell }: EditViewProps) {
  const boardError = editor.error?.location === 'board' ? editor.error.message : null;
  return (
    <>
      <div className="intro-row">
        <div className="intro-copy">
          <h1>Edit the board</h1>
          <p>Build a new traffic jam, then try to get out.</p>
        </div>
      </div>
      <div className="workbench">
        <section className="board-column" aria-label="Board editor">
          <div className="board-meta"><span>Custom layout</span><span className="chip">{draft.rows} × {draft.cols}</span></div>
          <PuzzleBoard board={draft} label="Editable puzzle board" mode="edit"
            selected={editor.selected} onSelect={editor.select} onCell={editor.placement ? editor.place : undefined}
            onRelocate={editor.relocate} />
          <div className="board-footer">
            <p role="status" className={boardError ? 'status status--error' : 'help-note'}>
              {boardError ?? (editor.placement ? 'Select an empty grid cell to place the vehicle.' : 'Drag a piece or select it to adjust its position and direction.')}
            </p>
          </div>
        </section>
        <aside className="side-column panel">
          <Editor board={draft} selected={editor.selected} onSelect={editor.select} onChange={editor.change} error={editor.error}
            onUndo={editor.undo} canUndo={editor.canUndo} onDone={onDone} onCancel={onCancel} onChooseCell={onChooseCell}
            onPlacementChange={editor.setPlacement} placement={editor.placement} />
        </aside>
      </div>
    </>
  );
}
