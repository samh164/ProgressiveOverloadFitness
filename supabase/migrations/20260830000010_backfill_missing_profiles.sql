-- Backfill profiles for any auth.users that predate the
-- on_auth_user_created trigger (20260830000002), e.g. a user who signed up
-- before this migration set existed.

insert into public.profiles (id)
select u.id
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
on conflict (id) do nothing;
