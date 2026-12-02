import Site from "@/components/site/Site";
import { getNow } from "@/lib/now";

// Live activity (GitHub, YouTube, Hugging Face) is refreshed every five minutes.
export const revalidate = 300;

export default async function Home() {
  const now = await getNow();
  return <Site now={now} />;
}
