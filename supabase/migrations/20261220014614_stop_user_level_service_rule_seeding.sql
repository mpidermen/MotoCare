create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, nama)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nama', ''))
  on conflict (id) do nothing;

  -- Service rules are created for each motorcycle when it is added in MotoCare.
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
