<?php

use Illuminate\Support\Facades\Schedule;

Schedule::command('godspeed:reconcile-payments')->everyFiveMinutes();
