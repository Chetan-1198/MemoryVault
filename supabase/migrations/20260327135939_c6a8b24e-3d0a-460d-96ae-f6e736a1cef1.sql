
-- Add soft delete columns to photos and albums
ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;
ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

ALTER TABLE public.albums ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;
ALTER TABLE public.albums ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- RLS policies for trash: users can view their own deleted items
CREATE POLICY "Users can view own deleted photos"
ON public.photos FOR SELECT TO public
USING (auth.uid() = user_id AND is_deleted = true);

CREATE POLICY "Users can view own deleted albums"
ON public.albums FOR SELECT TO public
USING (auth.uid() = user_id AND is_deleted = true);
