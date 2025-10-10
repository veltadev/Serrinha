import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useProject } from "@/contexts/ProjectContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Plus, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Receipt,
  AlertCircle,
  Pencil,
  Trash2
} from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const budgetSchema = z.object({
  item: z.string().min(1, "Item name is required"),
  category: z.string().min(1, "Category is required"),
  planned_amount: z.string().min(1, "Planned amount is required"),
  actual_amount: z.string().optional(),
  vendor: z.string().optional(),
  invoice_date: z.string().optional(),
  notes: z.string().optional(),
});

type BudgetFormData = z.infer<typeof budgetSchema>;

interface BudgetItem {
  id: string;
  item: string;
  category: string;
  planned_amount: number;
  actual_amount: number;
  vendor?: string;
  invoice_date?: string;
  notes?: string;
  created_at: string;
}

export default function Budget() {
  const { currentProject } = useProject();
  const { toast } = useToast();
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editItem, setEditItem] = useState<BudgetItem | null>(null);
  const [editItemName, setEditItemName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editPlanned, setEditPlanned] = useState("");
  const [editActual, setEditActual] = useState("");
  const [editVendor, setEditVendor] = useState("");
  const [editInvoiceDate, setEditInvoiceDate] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const form = useForm<BudgetFormData>({
    resolver: zodResolver(budgetSchema),
    defaultValues: {
      item: "",
      category: "",
      planned_amount: "",
      actual_amount: "",
      vendor: "",
      invoice_date: "",
      notes: "",
    },
  });

  const categories = [
    "Equipment",
    "Materials",
    "Labor",
    "Licensing",
    "Utilities",
    "Transportation",
    "Marketing",
    "Other"
  ];

  useEffect(() => {
    if (currentProject) {
      loadBudgetItems();
    }
  }, [currentProject]);

  const loadBudgetItems = async () => {
    if (!currentProject) return;

    try {
      const { data, error } = await supabase
        .from('budget')
        .select('*')
        .eq('project_id', currentProject.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBudgetItems(data || []);
    } catch (error) {
      console.error('Error loading budget items:', error);
      toast({
        title: "Error",
        description: "Failed to load budget items",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('budget').delete().eq('id', id);
      if (error) throw error;
      setBudgetItems((prev) => prev.filter((b) => b.id !== id));
      toast({ title: 'Deleted', description: 'Budget item deleted successfully' });
    } catch (error) {
      console.error('Error deleting budget item:', error);
      toast({ title: 'Error', description: 'Failed to delete budget item', variant: 'destructive' });
    }
  };

  const openEdit = (item: BudgetItem) => {
    setEditItem(item);
    setEditItemName(item.item);
    setEditCategory(item.category);
    setEditPlanned(String(item.planned_amount));
    setEditActual(String(item.actual_amount ?? ""));
    setEditVendor(item.vendor ?? "");
    setEditInvoiceDate(item.invoice_date ?? "");
    setEditNotes(item.notes ?? "");
    setIsEditOpen(true);
  };

  const handleUpdate = async () => {
    if (!editItem) return;
    try {
      const updatePayload: any = {
        item: editItemName.trim(),
        category: editCategory,
        planned_amount: parseFloat(editPlanned || "0"),
        actual_amount: editActual ? parseFloat(editActual) : 0,
        vendor: editVendor || null,
        invoice_date: editInvoiceDate || null,
        notes: editNotes || null,
      };
      const { data, error } = await supabase
        .from('budget')
        .update(updatePayload)
        .eq('id', editItem.id)
        .select('*')
        .single();
      if (error) throw error;
      setBudgetItems((prev) => prev.map((b) => (b.id === editItem.id ? (data as BudgetItem) : b)));
      setIsEditOpen(false);
      toast({ title: 'Updated', description: 'Budget item updated successfully' });
    } catch (error) {
      console.error('Error updating budget item:', error);
      toast({ title: 'Error', description: 'Failed to update budget item', variant: 'destructive' });
    }
  };

  const onSubmit = async (data: BudgetFormData) => {
    if (!currentProject) return;

    try {
      const { error } = await supabase.from('budget').insert([{
        project_id: currentProject.id,
        item: data.item,
        category: data.category,
        planned_amount: parseFloat(data.planned_amount),
        actual_amount: data.actual_amount ? parseFloat(data.actual_amount) : 0,
        vendor: data.vendor || null,
        invoice_date: data.invoice_date || null,
        notes: data.notes || null,
      }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Budget item added successfully",
      });

      form.reset();
      setIsDialogOpen(false);
      loadBudgetItems();
    } catch (error) {
      console.error('Error creating budget item:', error);
      toast({
        title: "Error",
        description: "Failed to create budget item",
        variant: "destructive",
      });
    }
  };

  const totalPlanned = budgetItems.reduce((sum, item) => sum + item.planned_amount, 0);
  const totalActual = budgetItems.reduce((sum, item) => sum + item.actual_amount, 0);
  const variance = totalActual - totalPlanned;

  if (!currentProject) {
    return <div>Please select a project</div>;
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Budget Management</h1>
          <p className="text-muted-foreground">
            Track project expenses and budget allocation
          </p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-soft">
              <Plus className="mr-2 h-4 w-4" />
              Add Budget Item
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Budget Item</DialogTitle>
              <DialogDescription>
                Add a new budget item to track expenses for your project.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="item"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Item Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter item name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="planned_amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Planned Amount</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="actual_amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Actual Amount</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" placeholder="0.00" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="vendor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vendor</FormLabel>
                      <FormControl>
                        <Input placeholder="Vendor name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="invoice_date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Additional notes..." {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Add Item</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Budget Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Planned Budget</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalPlanned.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total planned</p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actual Spent</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalActual.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Total spent</p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Variance</CardTitle>
            {variance >= 0 ? (
              <TrendingUp className="h-4 w-4 text-red-500" />
            ) : (
              <TrendingDown className="h-4 w-4 text-green-500" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${variance >= 0 ? 'text-red-500' : 'text-green-500'}`}>
              ${Math.abs(variance).toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {variance >= 0 ? 'Over budget' : 'Under budget'}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Items</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{budgetItems.length}</div>
            <p className="text-xs text-muted-foreground">Total items</p>
          </CardContent>
        </Card>
      </div>

      {/* Budget Items List */}
      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Budget Items</h2>
        
        {isLoading ? (
          <div>Loading...</div>
        ) : budgetItems.length === 0 ? (
          <Card className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="text-center text-muted-foreground">
                No budget items yet. Add your first budget item to get started.
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {budgetItems.map((item) => (
              <Card key={item.id} className="shadow-soft border-border bg-card/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{item.item}</CardTitle>
                      {item.vendor && (
                        <CardDescription>Vendor: {item.vendor}</CardDescription>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Dialog open={isEditOpen && editItem?.id === item.id} onOpenChange={(o) => setIsEditOpen(o)}>
                        <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                          <Pencil className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Edit Budget Item</DialogTitle>
                            <DialogDescription>Update budget item details.</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="grid gap-2">
                              <Label htmlFor="edit_item">Item Name</Label>
                              <Input id="edit_item" value={editItemName} onChange={(e) => setEditItemName(e.target.value)} />
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="edit_category">Category</Label>
                              <Select value={editCategory} onValueChange={setEditCategory}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                                <SelectContent>
                                  {categories.map((category) => (
                                    <SelectItem key={category} value={category}>
                                      {category}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label htmlFor="edit_planned">Planned Amount</Label>
                                <Input id="edit_planned" type="number" step="0.01" value={editPlanned} onChange={(e) => setEditPlanned(e.target.value)} />
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="edit_actual">Actual Amount</Label>
                                <Input id="edit_actual" type="number" step="0.01" value={editActual} onChange={(e) => setEditActual(e.target.value)} />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="grid gap-2">
                                <Label htmlFor="edit_vendor">Vendor</Label>
                                <Input id="edit_vendor" value={editVendor} onChange={(e) => setEditVendor(e.target.value)} />
                              </div>
                              <div className="grid gap-2">
                                <Label htmlFor="edit_invoice_date">Invoice Date</Label>
                                <Input id="edit_invoice_date" type="date" value={editInvoiceDate} onChange={(e) => setEditInvoiceDate(e.target.value)} />
                              </div>
                            </div>
                            <div className="grid gap-2">
                              <Label htmlFor="edit_notes">Notes</Label>
                              <Textarea id="edit_notes" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
                            </div>
                          </div>
                          <div className="flex justify-end gap-2 mt-4">
                            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                            <Button onClick={handleUpdate} disabled={!editItemName.trim() || !editCategory.trim()}>Save</Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                      <Badge variant="outline">{item.category}</Badge>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete budget item?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the budget item.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(item.id)}>Delete</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Planned</div>
                      <div className="text-lg font-semibold">${item.planned_amount.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Actual</div>
                      <div className="text-lg font-semibold">${item.actual_amount.toFixed(2)}</div>
                    </div>
                  </div>
                  
                  {item.invoice_date && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Calendar className="mr-2 h-4 w-4" />
                      Invoice Date: {new Date(item.invoice_date).toLocaleDateString()}
                    </div>
                  )}
                  
                  {item.notes && (
                    <div className="text-sm text-muted-foreground bg-secondary/30 p-3 rounded-lg">
                      {item.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}