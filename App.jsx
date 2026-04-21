
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

// =============================
// CONFIGURATION (TEACHER EDITS HERE)
// =============================
const WORDS = [
  { word: "knight", sentence: "The knight rode into the castle." },
  { word: "night", sentence: "The stars came out at night." },
  { word: "sun", sentence: "The sun is bright today." },
  { word: "son", sentence: "She read a book with her son." },
  { word: "so", sentence: "I was so excited for recess." },
  { word: "sew", sentence: "My grandma can sew a button." }
];

const STUDENTS = ["Jim", "George", "Sue", "Patsy", "Paul", "Sam", "Lou", "Katie"];
const TEACHER_PIN = "1234"; // CHANGE THIS
const AUDIO_LIMIT = 2;


// =============================
// STORAGE UTILITIES
// =============================
const loadAll = () => JSON.parse(localStorage.getItem("spellingData") || "{}");
const saveAll = data => localStorage.setItem("spellingData", JSON.stringify(data));

// =============================
export default function SpellingSystem() {
  const [student, setStudent] = useState("");
  const [phase, setPhase] = useState("menu");
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [answers, setAnswers] = useState({});
  const [audioCount, setAudioCount] = useState({});
  const [pin, setPin] = useState("");


  const data = loadAll();

  const wordList = phase === "retest" && data[student]?.pretest
    ? WORDS.filter(w => data[student].pretest[w.word] === false)
    : WORDS;

  const current = wordList[index];


  const speak = () => {
    const count = audioCount[current.word] || 0;
    if (count >= AUDIO_LIMIT) return;
    const synth = window.speechSynthesis;
    synth.speak(new SpeechSynthesisUtterance(current.word));
    synth.speak(new SpeechSynthesisUtterance(current.sentence));
    setAudioCount({ ...audioCount, [current.word]: count + 1 });
  };

  const submit = () => {
    const correct = input.trim().toLowerCase() === current.word;
    setAnswers({ ...answers, [current.word]: correct });
    setInput("");
    if (index + 1 < wordList.length) return setIndex(index + 1);

    const updated = loadAll();
    if (!updated[student]) updated[student] = {};
    updated[student][phase] = { ...answers, [current.word]: correct };
    saveAll(updated);

    setIndex(0);
    setAnswers({});
    setAudioCount({});
    setPhase("menu");
  };

  // =============================
  // TEACHER DASHBOARD + REPORTS
  // =============================
  if (phase === "teacher") {
    const exportCSV = () => {
      let csv = "Student,Phase,Word,Correct
";
      Object.entries(data).forEach(([s, phases]) => {
        Object.entries(phases).forEach(([p, words]) => {
          Object.entries(words).forEach(([w, v]) => {
            csv += `${s},${p},${w},${v}
`;
          });
        });
      });
      const blob = new Blob([csv], { type: "text/csv" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "spelling-data.csv";
      link.click();
    };

    const printStudentReport = (name, results) => {
      const missed = results.pretest
        ? Object.entries(results.pretest).filter(r => !r[1]).map(r => r[0])
        : [];
      const report = `Spelling Pretest Report


Student: ${name}


Words to Practice:
${missed.map(w => "• " + w).join("
") || "(All words correct!)"}`;


      const win = window.open("", "_blank");
      win.document.write(`<pre style='font-size:18px'>${report}</pre>`);
      win.document.close();
      win.print();
    };


    return (
      <div className="min-h-screen p-6">
        <h1 className="text-3xl font-bold mb-4">Teacher Dashboard</h1>
        {Object.entries(data).map(([name, results]) => (
          <Card key={name} className="mb-4">
            <CardContent className="space-y-2">
              <h2 className="font-semibold text-lg">{name}</h2>
              <p>Pretest missed: {results.pretest ? Object.entries(results.pretest).filter(r => !r[1]).map(r => r[0]).join(", ") || "None" : "—"}</p>
              <p>Friday retest missed: {results.retest ? Object.entries(results.retest).filter(r => !r[1]).map(r => r[0]).join(", ") || "None" : "—"}</p>
              <Button onClick={() => printStudentReport(name, results)}>Print Pretest Report</Button>
            </CardContent>
          </Card>
        ))}
        <Button onClick={exportCSV}>Export Full CSV</Button>
        <Button variant="secondary" onClick={() => setPhase("menu")}>Back</Button>
      </div>
    );
  }


  // =============================
  // PIN GATE
  // =============================
  if (phase === "pin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card>
          <CardContent className="space-y-4">
            <h2 className="font-bold text-xl">Teacher PIN</h2>
            <input className="border p-2" value={pin} onChange={e => setPin(e.target.value)} />
            <Button onClick={() => pin === TEACHER_PIN && setPhase("teacher")}>Enter</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // =============================
  // MENU / STUDENT SELECT
  // =============================
  if (phase === "menu") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-blue-50">
        <h1 className="text-4xl font-bold mb-6">Spelling Time ✨</h1>
        {STUDENTS.map(s => (
          <Button key={s} className="text-xl px-8 py-6" onClick={() => { setStudent(s); setPhase("pretest"); }}>{s}</Button>
        ))}
        <Button variant="secondary" onClick={() => setPhase("pin")}>Teacher Login</Button>
      </div>
    );
  }

  // =============================
  // FULL-SCREEN STUDENT TEST
  // =============================
  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50">
      <Card className="w-full max-w-xl">
        <CardContent className="space-y-6">
          <h2 className="text-3xl font-bold text-center">{phase === "pretest" ? "Monday Pretest" : "Friday Retest"}</h2>
          <p className="text-center text-xl">Word {index + 1} of {wordList.length}</p>
          <Button className="w-full text-xl" onClick={speak}>🔊 Hear the word</Button>
          <input className="border p-4 text-xl w-full" value={input} onChange={e => setInput(e.target.value)} />
          <Button className="w-full text-xl" onClick={submit}>Next</Button>
        </CardContent>
      </Card>
    </div>
  );
}
