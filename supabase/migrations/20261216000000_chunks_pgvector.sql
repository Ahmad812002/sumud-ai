-- create extension vector; chunks table, HNSW index, RLS

create extension if not exists vector with schema extensions;

CREATE Table public.chunks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  document_id   UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  chunk_index   int NOT NULL,
  content       TEXT NOT NULL,
  embedding     extensions.vector(1536) NOT NULL,
  UNIQUE (document_id, chunk_index) /* stops the same chunk being stored twice if an upload is retried. */ 
);

ALTER TABLE public.chunks ENABLE ROW LEVEL SECURITY;

CREATE INDEX ON chunks
    using hnsw (embedding vector_cosine_ops);


create index on public.chunks (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chunks TO service_role;

CREATE POLICY "Users can manage their own chunks" 
ON public.chunks
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);



