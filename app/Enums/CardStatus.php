<?php

namespace App\Enums;

enum CardStatus: string
{
    case Requested = 'requested';   // customer asked, waiting for an admin
    case Shipped = 'shipped';       // physical card approved and posted; customer activates it
    case Active = 'active';
    case Frozen = 'frozen';         // temporary, customer can unfreeze
    case Blocked = 'blocked';       // permanent, admin action (lost / stolen / fraud)
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';   // customer withdrew the request
}
