import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useUser } from "@/hooks/use-user";
import type { Quiz } from "@shared/schema";
import { COIN_COSTS } from "@shared/schema";
import { Plus, HelpCircle, Sparkles, Trash2, CheckCircle, XCircle, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

interface Question { question: string; options: string[]; answer: string; explanation?: string; }

export default function QuizPage() {
  const { user } = useUser();
  const { toast } = useToast();
  const [selected, setSelected] = useState<Quiz | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [topic, setTopic] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizMode, setQuizMode] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [showResults, setShowResults] = useState(false);

  const { data: quizzes = [], isLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/quizzes/generate", { topic, title: quizTitle || `${topic} Quiz` });
      return res.json();
    },
    onSuccess: (quiz) => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      setSelected(quiz);
      setShowCreate(false);
      setTopic("");
      setQuizTitle("");
      toast({ title: "Quiz generated!" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => { await apiRequest("DELETE", `/api/quizzes/${id}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      if (selected) setSelected(null);
    },
  });

  function startQuiz() {
    setQuizMode(true);
    setCurrentQ(0);
    setUserAnswers([]);
    setShowResults(false);
  }

  function handleAnswer(answer: string) {
    const newAnswers = [...userAnswers, answer];
    setUserAnswers(newAnswers);
    if (currentQ + 1 < questions.length) {
      setCurrentQ(currentQ + 1);
    } else {
      setShowResults(true);
    }
  }

  const questions: Question[] = (selected?.questions as any) || [];
  const correctCount = showResults ? userAnswers.filter((a, i) => a === questions[i]?.answer).length : 0;
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  return (
    <AppLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Quiz List */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-foreground">Quiz Generator</h1>
              <Button size="sm" onClick={() => setShowCreate(true)} data-testid="button-create-quiz">
                <Plus className="w-4 h-4 mr-1" />New Quiz
              </Button>
            </div>
            {isLoading ? (
              <div className="space-y-2">{[1, 2].map((i) => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}</div>
            ) : quizzes.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-sm">
                <HelpCircle className="w-8 h-8 mx-auto mb-2" />No quizzes yet
              </div>
            ) : (
              <div className="space-y-2">
                {quizzes.map((q) => (
                  <div
                    key={q.id}
                    className={cn(
                      "group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                      selected?.id === q.id ? "border-primary bg-primary/5" : "border-card-border bg-card hover:border-primary/40"
                    )}
                    onClick={() => { setSelected(q); setQuizMode(false); setShowResults(false); }}
                    data-testid={`card-quiz-${q.id}`}
                  >
                    <HelpCircle className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{q.title}</p>
                      <p className="text-xs text-muted-foreground">{((q.questions as any[]) || []).length} questions</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(q.id); }} className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Quiz Area */}
          <div className="lg:col-span-2">
            {!selected ? (
              <div className="h-64 flex items-center justify-center rounded-xl border-2 border-dashed border-border">
                <div className="text-center">
                  <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Select a quiz to start</p>
                </div>
              </div>
            ) : !quizMode ? (
              <Card className="border-card-border">
                <CardHeader>
                  <CardTitle>{selected.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{questions.length} questions</p>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    {questions.slice(0, 3).map((q, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted text-sm text-foreground">
                        <p className="font-medium">Q{i + 1}: {q.question}</p>
                      </div>
                    ))}
                    {questions.length > 3 && <p className="text-sm text-muted-foreground">...and {questions.length - 3} more</p>}
                  </div>
                  <Button className="w-full" onClick={startQuiz} data-testid="button-start-quiz">
                    Start Quiz
                  </Button>
                </CardContent>
              </Card>
            ) : showResults ? (
              <Card className="border-card-border">
                <CardContent className="p-8 text-center space-y-6">
                  <Trophy className="w-16 h-16 text-yellow-500 mx-auto" />
                  <div>
                    <p className="text-3xl font-bold text-foreground">{score}%</p>
                    <p className="text-muted-foreground">{correctCount} of {questions.length} correct</p>
                  </div>
                  <Progress value={score} className="h-3" />
                  <div className="space-y-3 text-left max-h-64 overflow-y-auto scrollbar-thin">
                    {questions.map((q, i) => (
                      <div key={i} className="p-3 rounded-lg bg-muted">
                        <div className="flex items-start gap-2">
                          {userAnswers[i] === q.answer
                            ? <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                            : <XCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />}
                          <div>
                            <p className="text-sm font-medium text-foreground">{q.question}</p>
                            <p className="text-xs text-muted-foreground">Your answer: {userAnswers[i]} | Correct: {q.answer}</p>
                            {q.explanation && <p className="text-xs text-muted-foreground mt-1 italic">{q.explanation}</p>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button onClick={startQuiz} data-testid="button-retake-quiz">Retake Quiz</Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="border-card-border">
                <CardContent className="p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">Question {currentQ + 1} of {questions.length}</p>
                    <Progress value={((currentQ + 1) / questions.length) * 100} className="w-32 h-2" />
                  </div>
                  <p className="text-lg font-semibold text-foreground">{questions[currentQ]?.question}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {questions[currentQ]?.options?.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleAnswer(opt)}
                        className="w-full p-3 text-left rounded-lg border border-border hover:border-primary hover:bg-primary/5 transition-all text-sm text-foreground font-medium"
                        data-testid={`option-quiz-${i}`}
                      >
                        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-muted text-xs font-bold mr-2">{String.fromCharCode(65 + i)}</span>
                        {opt}
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Generate Quiz</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Quiz title (optional)" value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} data-testid="input-quiz-title" />
            <Textarea placeholder="Topic or paste content to generate quiz from..." value={topic} onChange={(e) => setTopic(e.target.value)} rows={5} data-testid="input-quiz-topic" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={() => generateMutation.mutate()} disabled={!topic || generateMutation.isPending || (user?.plan !== "ultra" && (user?.coins ?? 0) < COIN_COSTS.quizGenerate)} data-testid="button-generate-quiz">
              <Sparkles className="w-4 h-4 mr-1" />
              {generateMutation.isPending ? "Generating..." : <><span>Generate Quiz</span><Badge variant="secondary" className="ml-2 text-xs">{COIN_COSTS.quizGenerate} coins</Badge></>}
            </Button>
            {user && user.plan !== "ultra" && (user.coins ?? 0) < COIN_COSTS.quizGenerate && (
              <p className="text-xs text-destructive text-center mt-1">Not enough coins. You have {user.coins ?? 0} coins.</p>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
