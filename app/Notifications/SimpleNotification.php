<?php

namespace App\Notifications;

class SimpleNotification extends BankNotification
{
    public function __construct(
        public string $kind,
        public string $title,
        public string $body,
        public string $level = 'info',
        public ?string $link = null,
        public bool $mail = false,
    ) {
        parent::__construct();
    }

    protected function payload(): array
    {
        return [
            'kind' => $this->kind,
            'title' => $this->title,
            'body' => $this->body,
            'level' => $this->level,
            'link' => $this->link,
        ];
    }

    protected function sendsMail(): bool
    {
        return $this->mail;
    }
}
