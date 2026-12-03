<?php

// Tillfällig felsökning – endast testmiljön
// ini_set("display_errors", "1");
// error_reporting(E_ALL);

// Tillfällig felsökning – endast testmiljön
ini_set("display_errors", "0");
ini_set("log_errors", "1");
ini_set("error_log", __DIR__ . "/../config/order-test-error.log");
error_reporting(E_ALL);

define("STRIPE_MODE", "test");
require __DIR__ . "/create-order.php";