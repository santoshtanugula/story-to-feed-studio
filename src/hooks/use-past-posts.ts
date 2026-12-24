import { useCallback, useEffect, useState } from "react";
import { addPosts, loadPosts, savePosts } from "@/lib/past-posts";
import { browserStorage } from "@/lib/storage";

/** The writer's past posts, kept in local storage and read after the first render. */
export function usePastPosts() {
  const [posts, setPosts] = useState<string[]>([]);
  const [restored, setRestored] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    setPosts(loadPosts(browserStorage()));
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) setSaved(savePosts(browserStorage(), posts));
  }, [restored, posts]);

  const add = useCallback((added: string[]) => setPosts((current) => addPosts(current, added)), []);
  const remove = useCallback(
    (post: string) => setPosts((current) => current.filter((p) => p !== post)),
    [],
  );
  const clear = useCallback(() => setPosts([]), []);

  return { posts, saved, add, remove, clear };
}
