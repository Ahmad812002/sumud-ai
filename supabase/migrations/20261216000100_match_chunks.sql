-- create function match_chunks(), revoke, and grant


create or replace function public.match_chunks(
  query_embedding extensions.vector(1536),
  match_user_id   uuid,
  max_distance    float,
  match_count     int   default 8 
) returns table (document_id uuid, file_name text, chunk_index int, content text, distance float)
language sql stable
set search_path = public, extensions
as $$
  select c.document_id, d.file_name, c.chunk_index, c.content,
         c.embedding <=> query_embedding as distance
  from chunks c
  join documents d on d.id = c.document_id
  where c.user_id = match_user_id
    and d.status = 'ready'
    and c.embedding <=> query_embedding <= max_distance
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

revoke execute on function public.match_chunks(extensions.vector, uuid, double precision, integer) from public, anon, authenticated;
grant execute on function public.match_chunks(extensions.vector, uuid, double precision, integer) to service_role;