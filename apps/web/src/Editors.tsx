import { useId, useState, type ReactNode } from "react";
import { ClipboardCheck, MessageSquareText, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  type AnalysisResult,
  categoryNames,
  unresolved,
} from "../../../packages/shared/src/schema";
import {
  briefText,
  checklistText,
  clientMessage,
  questionsText,
} from "../../../packages/shared/src/export";
import { CopyButton } from "./ui";
export type EditorProps = {
  review: AnalysisResult;
  change: (next: AnalysisResult) => void;
  notify: (s: string) => void;
};

export function InlineEditor({
  label,
  fields,
  save,
}: {
  label: string;
  fields: { label: string; value: string; long?: boolean }[];
  save: (values: string[]) => void;
}) {
  const id = useId();
  const [values, setValues] = useState<string[] | null>(null);
  if (!values)
    return (
      <button
        className="btn quiet small"
        type="button"
        onClick={() => setValues(fields.map((f) => f.value))}
        aria-label={label}
      >
        <Pencil size={14} />
        Edit
      </button>
    );
  return (
    <form
      className="inline-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (values.every((v) => v.trim())) {
          save(values.map((v) => v.trim()));
          setValues(null);
        }
      }}
    >
      {fields.map((f, i) => {
        const props = {
          value: values[i],
          required: true,
          maxLength: 20000,
          onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            setValues(values.map((v, j) => (j === i ? e.target.value : v))),
        };
        const fieldId = id + "-" + i;
        return (
          <div key={i}>
            <label htmlFor={fieldId}>{f.label}</label>
            {f.long ? (
              <textarea id={fieldId} {...props} rows={3} />
            ) : (
              <input id={fieldId} {...props} />
            )}
          </div>
        );
      })}
      <div className="action-row">
        <button className="btn primary small" type="submit">
          Save changes
        </button>
        <button className="btn quiet small" type="button" onClick={() => setValues(null)}>
          Cancel
        </button>
      </div>
    </form>
  );
}
export function SectionHead({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="result-head">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
function AddRow({ label, add }: { label: string; add: (name: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="add-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) {
          add(value.trim());
          setValue("");
        }
      }}
    >
      <input
        aria-label={label}
        value={value}
        placeholder={label}
        maxLength={400}
        required
        onChange={(e) => setValue(e.target.value)}
      />
      <button className="btn outline small" type="submit">
        <Plus size={15} />
        Add
      </button>
    </form>
  );
}
export function BriefEditor({
  review,
  change,
  notify,
  baseline,
}: EditorProps & { baseline: AnalysisResult }) {
  return (
    <>
      <SectionHead
        title="Project brief"
        description="Edit the draft before sharing it with your client."
        action={<CopyButton label="Copy brief" value={briefText(review)} notify={notify} />}
      />
      <div className="section-tools">
        <span>{review.brief.length} sections</span>
        <button
          className="btn quiet small"
          onClick={() => {
            change({ ...review, brief: structuredClone(baseline.brief) });
            notify("Generated brief restored.");
          }}
        >
          <RotateCcw size={14} />
          Reset brief
        </button>
      </div>
      <div className="document-paper">
        {review.brief.map((b) => (
          <article className="brief-field" key={b.id}>
            <div className="between">
              <h3>{b.label}</h3>
              {b.edited && <span className="manual">User edited</span>}
            </div>
            <p className={"preserve " + (b.value === unresolved ? "pending-text" : "")}>
              {b.value}
            </p>
            <div className="item-controls">
              <InlineEditor
                label={"Edit " + b.label}
                fields={[
                  { label: "Section heading", value: b.label },
                  { label: "Section content", value: b.value, long: true },
                ]}
                save={([label, value]) =>
                  change({
                    ...review,
                    brief: review.brief.map((f) =>
                      f.id === b.id ? { ...f, label, value, edited: true } : f,
                    ),
                  })
                }
              />
              <CopyButton
                value={b.label + "\n" + b.value}
                label={"Copy " + b.label}
                iconOnly
                notify={notify}
              />
              <button
                type="button"
                className="btn quiet small icon-only"
                aria-label={"Remove " + b.label}
                onClick={() =>
                  change({ ...review, brief: review.brief.filter((f) => f.id !== b.id) })
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          </article>
        ))}
      </div>
      <AddRow
        label="New section heading"
        add={(label) =>
          change({
            ...review,
            brief: [
              ...review.brief,
              {
                id: crypto.randomUUID(),
                label,
                value: unresolved,
                requirementIds: [],
                status: "missing",
                edited: true,
              },
            ],
          })
        }
      />
    </>
  );
}
export function Deliverables({ review, change, notify }: EditorProps) {
  const items = review.deliverables;
  return (
    <>
      <SectionHead
        title="Deliverables checklist"
        description="Track the outputs supported by the request and add your own items."
        action={<CopyButton label="Copy checklist" value={checklistText(review)} notify={notify} />}
      />
      <p className="list-counter">
        <ClipboardCheck size={16} />
        {items.filter((i) => i.checked).length} of {items.length} checked
      </p>
      {!items.length && (
        <p className="empty-inline">
          There are no confirmed deliverables yet. You can add a custom item below.
        </p>
      )}
      {items.map((d) => (
        <article className="edit-card" key={d.id}>
          <div className="check-row">
            <input
              type="checkbox"
              aria-label={"Mark " + d.title + " complete"}
              checked={d.checked}
              onChange={() =>
                change({
                  ...review,
                  deliverables: items.map((i) =>
                    i.id === d.id ? { ...i, checked: !i.checked } : i,
                  ),
                })
              }
            />
            <div>
              <h3 className={d.checked ? "done" : ""}>{d.title}</h3>
              {d.description.toLowerCase() !== d.title.toLowerCase() && <p>{d.description}</p>}
              <span className="subtle">
                {!d.requirementIds.length
                  ? "User added"
                  : d.edited
                    ? "User edited"
                    : "From confirmed scope"}
              </span>
            </div>
          </div>
          <div className="item-controls">
            <InlineEditor
              label={"Edit " + d.title}
              fields={[
                { label: "Item title", value: d.title },
                { label: "Item description", value: d.description, long: true },
              ]}
              save={([title, description]) =>
                change({
                  ...review,
                  deliverables: items.map((i) =>
                    i.id === d.id ? { ...i, title, description, edited: true } : i,
                  ),
                })
              }
            />
            <button
              className="btn quiet small icon-only"
              aria-label={"Remove " + d.title}
              onClick={() =>
                change({ ...review, deliverables: items.filter((i) => i.id !== d.id) })
              }
            >
              <Trash2 size={14} />
            </button>
          </div>
        </article>
      ))}
      <AddRow
        label="New checklist item"
        add={(title) =>
          change({
            ...review,
            deliverables: [
              ...items,
              {
                id: crypto.randomUUID(),
                title,
                description: title,
                checked: false,
                requirementIds: [],
                edited: true,
              },
            ],
          })
        }
      />
    </>
  );
}
export function Questions({
  review,
  change,
  notify,
  selected,
  setSelected,
}: EditorProps & { selected: string[]; setSelected: (ids: string[]) => void }) {
  const qs = review.questions,
    selectedQs = qs.filter((q) => selected.includes(q.id));
  return (
    <>
      <SectionHead
        title="Client questions"
        description="Select the questions to include in your client message."
        action={
          <CopyButton label="Copy all questions" value={questionsText(review)} notify={notify} />
        }
      />
      {qs.map((q, i) => (
        <article className="edit-card" key={q.id}>
          <div className="between">
            <span className={"priority " + q.priority}>{q.priority} priority</span>
            <span className="subtle">{categoryNames[q.category]}</span>
          </div>
          <h3 className="question-title">
            {i + 1}. {q.question}
          </h3>
          <p>{q.reason}</p>
          {q.edited && <span className="manual">User edited</span>}
          <div className="item-controls">
            <label className="include-question">
              <input
                type="checkbox"
                checked={selected.includes(q.id)}
                onChange={() =>
                  setSelected(
                    selected.includes(q.id)
                      ? selected.filter((id) => id !== q.id)
                      : [...selected, q.id],
                  )
                }
              />
              Include in message
            </label>
            <InlineEditor
              label={"Edit question " + (i + 1)}
              fields={[{ label: "Question", value: q.question, long: true }]}
              save={([question]) =>
                change({
                  ...review,
                  questions: qs.map((item) =>
                    item.id === q.id ? { ...item, question, edited: true } : item,
                  ),
                })
              }
            />
            <CopyButton
              label={"Copy question " + (i + 1)}
              value={q.question}
              notify={notify}
              iconOnly
            />
          </div>
        </article>
      ))}
      <div className="message-preview">
        <h3>
          <MessageSquareText size={18} />
          Client-ready message
        </h3>
        <p className="preserve">
          {selectedQs.length ? clientMessage(selectedQs) : "Select at least one question above."}
        </p>
        <CopyButton
          label="Copy client message"
          value={selectedQs.length ? clientMessage(selectedQs) : ""}
          notify={notify}
        />
      </div>
    </>
  );
}
