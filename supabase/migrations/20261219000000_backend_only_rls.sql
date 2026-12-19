-- With Users can manage their own .... policy, any logged-in user can take their access token and call Supabase directly, skipping FastAPI. 
-- For example: POST https://<project>.supabase.co/rest/v1/chunks with the public anon key. they were have all rights.

drop policy "Users can manage their own chunks"    on public.chunks;
drop policy "Users can manage their own documents" on public.documents;

-- now read only 

create policy "Users can read their own documents"
on public.documents
for select
to authenticated
using ((select auth.uid()) = user_id);