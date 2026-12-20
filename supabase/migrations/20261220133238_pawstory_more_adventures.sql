-- Leave existing template settings (including owner-disabled themes) intact.
insert into public.story_templates (id)
values ('birthday'), ('space-explorer'), ('pirate-treasure'), ('the-day-i-found-you')
on conflict (id) do nothing;
