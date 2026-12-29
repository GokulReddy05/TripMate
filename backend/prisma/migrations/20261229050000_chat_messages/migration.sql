-- What a user and the AI assistant said to each other
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chat_messages_role_check" CHECK ("role" IN ('user', 'assistant')),
    CONSTRAINT "chat_messages_text_check" CHECK (char_length("text") BETWEEN 1 AND 8000)
);

CREATE INDEX "chat_messages_user_id_created_at_idx" ON "chat_messages"("user_id", "created_at");

ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chat_messages" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "chat_messages" FROM anon, authenticated;

COMMENT ON TABLE "chat_messages" IS 'What a user and the AI assistant said to each other.';
