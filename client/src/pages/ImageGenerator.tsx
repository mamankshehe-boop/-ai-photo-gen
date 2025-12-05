import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function ImageGenerator() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const generateMutation = trpc.image.generate.useMutation();
  const listQuery = trpc.image.list.useQuery();
  const deleteMutation = trpc.image.delete.useMutation();

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    setIsGenerating(true);
    try {
      await generateMutation.mutateAsync({ prompt });
      setPrompt("");
      toast.success("Image generated successfully!");
      await listQuery.refetch();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to generate image";
      toast.error(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = async (imageId: number) => {
    try {
      await deleteMutation.mutateAsync({ imageId });
      toast.success("Image deleted");
      await listQuery.refetch();
    } catch (error) {
      toast.error("Failed to delete image");
    }
  };

  const handleDownload = (imageUrl: string) => {
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `generated-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">AI Photo Generator</h1>
          <p className="text-slate-600">Create stunning images from text descriptions</p>
        </div>

        {/* Generation Form */}
        <Card className="mb-8 p-6 bg-white shadow-sm border-slate-200">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Image Description
              </label>
              <Input
                type="text"
                placeholder="Describe the image you want to generate..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleGenerate()}
                disabled={isGenerating}
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Image"
              )}
            </Button>
          </div>
        </Card>

        {/* Gallery */}
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-4">
            {listQuery.data?.length ? `Generated Images (${listQuery.data.length})` : "No images yet"}
          </h2>

          {listQuery.isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
          ) : listQuery.data && listQuery.data.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listQuery.data.map((image) => (
                <Card
                  key={image.id}
                  className="overflow-hidden bg-white shadow-sm border-slate-200 hover:shadow-md transition-shadow"
                >
                  {image.status === "completed" && image.imageUrl ? (
                    <>
                      <div className="relative bg-slate-100 aspect-square overflow-hidden">
                        <img
                          src={image.imageUrl}
                          alt={image.prompt}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4">
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{image.prompt}</p>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => handleDownload(image.imageUrl)}
                            size="sm"
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                          <Button
                            onClick={() => handleDelete(image.id)}
                            size="sm"
                            className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                          >
                            <Trash2 className="h-4 w-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </>
                  ) : image.status === "failed" ? (
                    <div className="aspect-square flex items-center justify-center bg-red-50 p-4">
                      <div className="text-center">
                        <p className="text-sm font-medium text-red-900 mb-2">Generation Failed</p>
                        <p className="text-xs text-red-700">{image.errorMessage}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-square flex items-center justify-center bg-slate-100">
                      <div className="text-center">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
                        <p className="text-sm text-slate-600">Generating...</p>
                      </div>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-12 text-center bg-white border-slate-200">
              <p className="text-slate-600">Start by entering a prompt above to generate your first image</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
