import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
export function SupportLink() {
  const { data } = useQuery({
    queryKey: ["platform-support"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_support")
        .select("telegram_url")
        .eq("id", true)
        .single();
      if (error) throw error;
      return data;
    },
    staleTime: 30000,
    refetchInterval: 60000,
  });
  if (!data?.telegram_url) return null;
  return (
    <Button asChild variant="ghost" className="w-full justify-start">
      <a href={data.telegram_url} target="_blank" rel="noopener noreferrer">
        <Send />
        Telegram সাপোর্ট
      </a>
    </Button>
  );
}
