import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { HelpCircle, Plus, Trash2, Edit2, Save, X, Loader2, RefreshCw, ToggleLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { faqAPI } from "@/lib/api";

interface FAQ {
  id: string;
  keywords: string;
  answer: string;
  priority: number;
  is_active: boolean;
}

const FAQManager = () => {
  const { toast } = useToast();
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({ keywords: "", answer: "" });
  const [newFaq, setNewFaq] = useState({ keywords: "", answer: "" });
  const [showAddForm, setShowAddForm] = useState(false);

  useEffect(() => {
    fetchFaqs();
  }, []);

  const fetchFaqs = async () => {
    setIsLoading(true);
    try {
      const response = await faqAPI.getAll();
      if (response.success && response.data.faqs) {
        setFaqs(response.data.faqs);
      }
    } catch (error: any) {
      toast({
        title: "Failed to load FAQs",
        description: error.message || "Could not fetch FAQs.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newFaq.keywords.trim() || !newFaq.answer.trim()) {
      toast({
        title: "Missing information",
        description: "Please fill in both keywords and answer.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await faqAPI.create({
        keywords: newFaq.keywords,
        answer: newFaq.answer,
      });

      if (response.success) {
        setFaqs([response.data.faq, ...faqs]);
        setNewFaq({ keywords: "", answer: "" });
        setShowAddForm(false);
        toast({
          title: "FAQ added! ✅",
          description: "Your new FAQ has been saved and is now active.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to add FAQ",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const response = await faqAPI.delete(id);
      if (response.success) {
        setFaqs(faqs.filter((faq) => faq.id !== id));
        toast({
          title: "FAQ deleted",
          description: "The FAQ has been removed.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to delete FAQ",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const startEditing = (faq: FAQ) => {
    setEditingId(faq.id);
    setEditData({ keywords: faq.keywords, answer: faq.answer });
  };

  const handleUpdate = async (id: string) => {
    if (!editData.keywords.trim() || !editData.answer.trim()) {
      toast({
        title: "Missing information",
        description: "Keywords and answer cannot be empty.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await faqAPI.update(id, {
        keywords: editData.keywords,
        answer: editData.answer,
      });

      if (response.success) {
        setFaqs(faqs.map((faq) => (faq.id === id ? response.data.faq : faq)));
        setEditingId(null);
        toast({
          title: "FAQ updated! ✅",
          description: "Your changes have been saved.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to update FAQ",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (id: string) => {
    try {
      const response = await faqAPI.toggle(id);
      if (response.success) {
        setFaqs(faqs.map((faq) => (faq.id === id ? response.data.faq : faq)));
        const isNowActive = response.data.faq.is_active;
        toast({
          title: isNowActive ? "FAQ enabled ✅" : "FAQ disabled",
          description: isNowActive
            ? "This FAQ will now match customer messages."
            : "This FAQ is paused and won't match messages.",
        });
      }
    } catch (error: any) {
      toast({
        title: "Failed to toggle FAQ",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Loading FAQs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            FAQ Manager
          </h1>
          <p className="text-muted-foreground mt-1">
            Create automated responses for common questions.
            {faqs.length > 0 && (
              <span className="ml-2 text-xs text-primary">
                {faqs.length} FAQ{faqs.length !== 1 ? 's' : ''} • {faqs.filter(f => f.is_active).length} active
              </span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchFaqs} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="cosmic"
            onClick={() => setShowAddForm(true)}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add FAQ
          </Button>
        </div>
      </div>

      {/* Add new FAQ form */}
      {showAddForm && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Card variant="cosmic">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5" />
                Add New FAQ
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newKeywords">Keywords (comma separated)</Label>
                <Input
                  id="newKeywords"
                  placeholder="e.g., book, appointment, schedule"
                  value={newFaq.keywords}
                  onChange={(e) => setNewFaq({ ...newFaq, keywords: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newAnswer">Answer</Label>
                <Textarea
                  id="newAnswer"
                  rows={3}
                  placeholder="Enter the response for these keywords..."
                  value={newFaq.answer}
                  onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleAdd} disabled={isSaving} className="flex items-center gap-2">
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isSaving ? "Saving..." : "Save FAQ"}
                </Button>
                <Button variant="outline" onClick={() => { setShowAddForm(false); setNewFaq({ keywords: "", answer: "" }); }}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Empty state */}
      {faqs.length === 0 && !showAddForm && (
        <Card variant="glass">
          <CardContent className="p-12 text-center">
            <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No FAQs yet</h3>
            <p className="text-muted-foreground mb-4">
              Add FAQs so your bot can automatically answer common customer questions.
            </p>
            <Button variant="cosmic" onClick={() => setShowAddForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First FAQ
            </Button>
          </CardContent>
        </Card>
      )}

      {/* FAQ List */}
      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <motion.div
            key={faq.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card variant="glass" className={!faq.is_active ? 'opacity-60' : ''}>
              <CardContent className="p-6">
                {editingId === faq.id ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Keywords</Label>
                      <Input
                        value={editData.keywords}
                        onChange={(e) => setEditData({ ...editData, keywords: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Answer</Label>
                      <Textarea
                        rows={3}
                        value={editData.answer}
                        onChange={(e) => setEditData({ ...editData, answer: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleUpdate(faq.id)} disabled={isSaving}>
                        {isSaving ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
                        {isSaving ? "Saving..." : "Save"}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <HelpCircle className="w-4 h-4 text-primary" />
                          <span className="text-xs font-medium text-primary uppercase tracking-wider">
                            Keywords
                          </span>
                          {!faq.is_active && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                              Paused
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 mb-4">
                          {faq.keywords.split(",").map((keyword, i) => (
                            <span
                              key={i}
                              className="px-2 py-1 text-xs rounded-full bg-primary/10 text-primary border border-primary/20"
                            >
                              {keyword.trim()}
                            </span>
                          ))}
                        </div>
                        <p className="text-foreground whitespace-pre-line">{faq.answer}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleToggle(faq.id)}
                          title={faq.is_active ? "Pause FAQ" : "Enable FAQ"}
                        >
                          <ToggleLeft className={`w-4 h-4 ${faq.is_active ? 'text-green-500' : 'text-muted-foreground'}`} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditing(faq)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(faq.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default FAQManager;
