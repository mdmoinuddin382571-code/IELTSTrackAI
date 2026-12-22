import { useState } from "react";
import { Link } from "react-router";
import { Check, ArrowRight, Play } from "lucide-react";
import { Wave } from "./Public";
export default function Preview() {
  const [tab, T] = useState(0),
    [answer, A] = useState(""),
    [tasks, S] = useState([false, false, false]);
  const options = ["Reading", "Speaking", "Study plan"];
  return (
    <article className="preview">
      <label>INTERACTIVE PREVIEW</label>
      <h2>Try a study session</h2>
      <div className="flex gap-2 flex-wrap mb-6">
        {options.map((t, i) => (
          <button
            key={t}
            className={"btn small " + (i === tab ? "" : "light")}
            onClick={() => T(i)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <div className="cards">
          <div>
            <h3>The neighbourhood orchard</h3>
            <p>
              When volunteers planted the first apple trees in 2019, only members could visit. Two
              years later, the gates opened to the public. Today anyone can pick fruit on weekends.
            </p>
          </div>
          <div>
            <strong>True, False or Not Given?</strong>
            <p>The orchard was open to everyone in 2019.</p>
            {["True", "False", "Not Given"].map((x) => (
              <button
                key={x}
                className={"mr-2 mb-2 btn small " + (answer === x ? "" : "light")}
                onClick={() => A(x)}
              >
                {x}
              </button>
            ))}
            <p role="status">
              {answer &&
                (answer === "False"
                  ? "Correct. Only members could visit in 2019."
                  : "Not quite. Look at the first sentence again.")}
            </p>
          </div>
        </div>
      ) : tab === 1 ? (
        <>
          <Wave />
          <h3>Part 1 · Your neighbourhood</h3>
          <p>What do you enjoy most about the area where you live?</p>
          {window.speechSynthesis && (
            <button
              className="btn light"
              onClick={() => {
                speechSynthesis.cancel();
                const u = new SpeechSynthesisUtterance(
                  "What do you enjoy most about the area where you live?",
                );
                u.lang = "en-GB";
                speechSynthesis.speak(u);
              }}
            >
              <Play />
              Hear sample question
            </button>
          )}
        </>
      ) : (
        <>
          <h3>Sample day · 45 minutes</h3>
          <progress value={tasks.filter(Boolean).length} max={3} />
          {[
            "Reading · Identify keywords",
            "Writing · Plan a discussion essay",
            "Speaking · Record a practice answer",
          ].map((x, i) => (
            <label key={x}>
              <input
                type="checkbox"
                checked={tasks[i]}
                onChange={() => S(tasks.map((t, j) => (j === i ? !t : t)))}
              />
              {x} · 15 min
            </label>
          ))}
        </>
      )}
      <Link className="btn mt-5" to={["/practice/reading", "/speaking", "/study-plan"][tab]}>
        Continue <ArrowRight size={16} />
      </Link>
    </article>
  );
}
