-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Dec 04, 2026 at 12:12 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `banktech`
--

-- --------------------------------------------------------

--
-- Table structure for table `accounts`
--

CREATE TABLE `accounts` (
  `id` char(26) NOT NULL,
  `user_id` char(26) DEFAULT NULL,
  `kind` varchar(10) NOT NULL DEFAULT 'customer',
  `system_code` varchar(40) DEFAULT NULL,
  `name` varchar(80) NOT NULL,
  `iban` varchar(34) DEFAULT NULL,
  `bic` varchar(11) DEFAULT NULL,
  `currency` char(3) NOT NULL DEFAULT 'EUR',
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `balance_minor` bigint(20) NOT NULL DEFAULT 0,
  `held_minor` bigint(20) NOT NULL DEFAULT 0,
  `opened_by` char(26) DEFAULT NULL,
  `closed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `accounts`
--

INSERT INTO `accounts` (`id`, `user_id`, `kind`, `system_code`, `name`, `iban`, `bic`, `currency`, `status`, `balance_minor`, `held_minor`, `opened_by`, `closed_at`, `created_at`, `updated_at`) VALUES
('01m8xxhmejw5rp0kh98yewjfbf', NULL, 'system', 'fee_revenue', 'Fee revenue', NULL, NULL, 'EUR', 'active', 2115, 0, NULL, NULL, '2026-12-03 06:49:54', '2026-11-29 12:56:00'),
('01m8xxhmeseffe53qke9xk7gtg', NULL, 'system', 'sepa_settlement', 'SEPA settlement (outgoing)', NULL, NULL, 'EUR', 'active', 299000, 0, NULL, NULL, '2026-12-03 06:49:54', '2026-11-29 12:56:00'),
('01m8xxhmew3t3sxpndvrq2b32m', NULL, 'system', 'swift_settlement', 'SWIFT settlement (outgoing)', NULL, NULL, 'EUR', 'active', 65000, 0, NULL, NULL, '2026-12-03 06:49:54', '2026-11-25 11:42:00'),
('01m8xxhmf0xw2bbqyxgyfy44gy', NULL, 'system', 'incoming_settlement', 'Incoming funds (deposits)', NULL, NULL, 'EUR', 'active', -3955000, 0, NULL, NULL, '2026-12-03 06:49:54', '2026-11-24 10:31:00'),
('01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'customer', NULL, 'Main account', 'DE28500509995337838913', 'BTECDEFFXXX', 'EUR', 'active', 811535, 126625, '01m8xxhmqnfph4zryrsydh5hna', NULL, '2026-11-03 03:44:00', '2026-12-03 04:05:00'),
('01m8xxhp9z8z6dy301hb8drhfr', '01m8xxhp9yckeas4mzm5bafjp9', 'customer', NULL, 'Main account', 'DE97500509996729685724', 'BTECDEFFXXX', 'EUR', 'active', 281550, 0, '01m8xxhmqnfph4zryrsydh5hna', NULL, '2026-11-04 04:21:00', '2026-11-23 10:23:00'),
('01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'customer', NULL, 'Business account', 'DE95500509998492493241', 'BTECDEFFXXX', 'EUR', 'active', 2030800, 1400100, '01m8xxhmqnfph4zryrsydh5hna', NULL, '2026-11-06 04:58:00', '2026-12-03 05:56:00'),
('01m8xxhpthbgbhja2v6fbc1rrc', '01m8xxhptg55z30ptfj85adq83', 'customer', NULL, 'Main account', 'DE04500509996599798481', 'BTECDEFFXXX', 'EUR', 'active', 390000, 24100, '01m8xxhmqnfph4zryrsydh5hna', NULL, '2026-11-13 05:35:00', '2026-12-03 04:42:00'),
('01m8xxhqp465w31vx12243c9r8', '01m8xxhmyc2hvhq16krcwxt0g4', 'customer', NULL, 'Savings', 'DE87500509996709537258', 'BTECDEFFXXX', 'EUR', 'active', 75000, 0, '01m8xxhmqnfph4zryrsydh5hna', NULL, '2026-11-08 06:12:00', '2026-12-02 03:28:00');

-- --------------------------------------------------------

--
-- Table structure for table `announcements`
--

CREATE TABLE `announcements` (
  `id` char(26) NOT NULL,
  `title` varchar(120) NOT NULL,
  `body` text NOT NULL,
  `level` varchar(10) NOT NULL DEFAULT 'info',
  `created_by` char(26) DEFAULT NULL,
  `recipients_count` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `announcements`
--

INSERT INTO `announcements` (`id`, `title`, `body`, `level`, `created_by`, `recipients_count`, `delivered_at`, `created_at`, `updated_at`) VALUES
('01m8xzsw8dx0jaq2fzjyaf9vdn', 'SEPA Instant is live', 'Send euros to any SEPA bank in seconds, 24/7, up to 100,000 EUR per payment. Choose \"SEPA Instant\" when you send money.', 'success', '01m8xxhmqnfph4zryrsydh5hna', 4, '2026-11-28 10:15:00', '2026-11-28 10:15:00', '2026-11-28 10:15:00');

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_id` char(26) DEFAULT NULL,
  `action` varchar(60) NOT NULL,
  `subject_type` varchar(60) DEFAULT NULL,
  `subject_id` varchar(26) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `meta` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`meta`)),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `actor_id`, `action`, `subject_type`, `subject_id`, `ip_address`, `meta`, `created_at`) VALUES
(1, '01m8xxhmqnfph4zryrsydh5hna', 'account.opened', 'Account', '01m8xxhmydxd2agtqqp48wjthr', '127.0.0.1', '{\"iban\":\"DE28500509995337838913\",\"user_id\":\"01m8xxhmyc2hvhq16krcwxt0g4\"}', '2026-11-03 03:44:00'),
(2, '01m8xxhmqnfph4zryrsydh5hna', 'card.requested', 'Card', '01m8xxhmyzgexrce8q5mzhck02', '127.0.0.1', '{\"type\":\"virtual\"}', '2026-11-03 03:44:00'),
(3, '01m8xxhmqnfph4zryrsydh5hna', 'card.issued', 'Card', '01m8xxhmyzgexrce8q5mzhck02', '127.0.0.1', '{\"last4\":\"4308\"}', '2026-11-03 03:44:00'),
(4, '01m8xxhmqnfph4zryrsydh5hna', 'registration.approved', 'RegistrationRequest', '01M8XXHMQS4F2SBNS9ZZP270V6', '127.0.0.1', '{\"reference\":\"REG-N6W5B3SR\",\"user_id\":\"01m8xxhmyc2hvhq16krcwxt0g4\"}', '2026-11-03 03:44:00'),
(5, '01m8xxhmqnfph4zryrsydh5hna', 'account.opened', 'Account', '01m8xxhp9z8z6dy301hb8drhfr', '127.0.0.1', '{\"iban\":\"DE97500509996729685724\",\"user_id\":\"01m8xxhp9yckeas4mzm5bafjp9\"}', '2026-11-04 04:21:00'),
(6, '01m8xxhmqnfph4zryrsydh5hna', 'card.requested', 'Card', '01m8xxhpagcn48t97kdve4wz0d', '127.0.0.1', '{\"type\":\"virtual\"}', '2026-11-04 04:21:00'),
(7, '01m8xxhmqnfph4zryrsydh5hna', 'card.issued', 'Card', '01m8xxhpagcn48t97kdve4wz0d', '127.0.0.1', '{\"last4\":\"2326\"}', '2026-11-04 04:21:00'),
(8, '01m8xxhmqnfph4zryrsydh5hna', 'registration.approved', 'RegistrationRequest', '01M8XXHP3ETVYMJXDWMT1CA0CD', '127.0.0.1', '{\"reference\":\"REG-1VPJSS5D\",\"user_id\":\"01m8xxhp9yckeas4mzm5bafjp9\"}', '2026-11-04 04:21:00'),
(9, '01m8xxhmqnfph4zryrsydh5hna', 'account.opened', 'Account', '01m8xxhpk0966603ghgysn5xna', '127.0.0.1', '{\"iban\":\"DE95500509998492493241\",\"user_id\":\"01m8xxhpjzjar4g2chqtz2jsre\"}', '2026-11-06 04:58:00'),
(10, '01m8xxhmqnfph4zryrsydh5hna', 'registration.approved', 'RegistrationRequest', '01M8XXHPC94ZKZWASYVVV95E53', '127.0.0.1', '{\"reference\":\"REG-9595E1P2\",\"user_id\":\"01m8xxhpjzjar4g2chqtz2jsre\"}', '2026-11-06 04:58:00'),
(11, '01m8xxhmqnfph4zryrsydh5hna', 'account.opened', 'Account', '01m8xxhpthbgbhja2v6fbc1rrc', '127.0.0.1', '{\"iban\":\"DE04500509996599798481\",\"user_id\":\"01m8xxhptg55z30ptfj85adq83\"}', '2026-11-13 05:35:00'),
(12, '01m8xxhmqnfph4zryrsydh5hna', 'registration.approved', 'RegistrationRequest', '01M8XXHPKX88CTNMGE0F8FY6S8', '127.0.0.1', '{\"reference\":\"REG-F67TKR1E\",\"user_id\":\"01m8xxhptg55z30ptfj85adq83\"}', '2026-11-13 05:35:00'),
(13, '01m8xxhmqnfph4zryrsydh5hna', 'account.opened', 'Account', '01m8xxhqp465w31vx12243c9r8', '127.0.0.1', '{\"iban\":\"DE87500509996709537258\",\"user_id\":\"01m8xxhmyc2hvhq16krcwxt0g4\"}', '2026-11-08 06:12:00'),
(14, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqpnspja68729bvsntjq', '127.0.0.1', '{\"reference\":\"BT-0SV3W721X3\",\"amount_minor\":325000}', '2026-11-05 06:49:00'),
(15, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqqehka14mjyf2k2xsjg', '127.0.0.1', '{\"reference\":\"BT-R8DJABV5SX\",\"amount_minor\":325000}', '2026-11-19 07:26:00'),
(16, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqr9nys1j9n4mqs4862d', '127.0.0.1', '{\"reference\":\"BT-P6QGR5F0JB\",\"amount_minor\":325000}', '2026-12-02 08:03:00'),
(17, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqs18y5zk792d1q1ebw5', '127.0.0.1', '{\"reference\":\"BT-G50F88WBSV\",\"amount_minor\":280000}', '2026-11-06 08:40:00'),
(18, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqt0tj01363bvjt6bzqh', '127.0.0.1', '{\"reference\":\"BT-4S9KNFDFEG\",\"amount_minor\":1850000}', '2026-11-07 09:17:00'),
(19, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqtt7xd1p9esvnfnveqe', '127.0.0.1', '{\"reference\":\"BT-32R91S1VF3\",\"amount_minor\":210000}', '2026-11-14 09:54:00'),
(20, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.deposit', 'Transaction', '01m8xxhqvjcy2syccvrh21ayrz', '127.0.0.1', '{\"reference\":\"BT-C8PJJ8TJCF\",\"amount_minor\":640000}', '2026-11-24 10:31:00'),
(21, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhqws912r6pxrrbkcp39x', '127.0.0.1', '{\"status\":\"pending\",\"internal\":true}', '2026-11-06 11:08:00'),
(22, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhqws912r6pxrrbkcp39x', '127.0.0.1', '{\"reason\":null}', '2026-11-06 11:08:00'),
(23, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhqxetf5hp6yknb1rs2bg', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-11-09 11:45:00'),
(24, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhqxetf5hp6yknb1rs2bg', '127.0.0.1', '{\"reason\":null}', '2026-11-09 11:45:00'),
(25, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhqy9wh1h2z7wemgfvrpf', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-11-21 12:22:00'),
(26, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhqy9wh1h2z7wemgfvrpf', '127.0.0.1', '{\"reason\":null}', '2026-11-21 12:22:00'),
(27, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhqz4prcs31vannbpykac', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-11-30 02:59:00'),
(28, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhqz4prcs31vannbpykac', '127.0.0.1', '{\"reason\":null}', '2026-11-30 02:59:00'),
(29, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhqzxyrame8k89jyqz0ag', '127.0.0.1', '{\"status\":\"pending\",\"internal\":true}', '2026-11-22 03:36:00'),
(30, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhqzxyrame8k89jyqz0ag', '127.0.0.1', '{\"reason\":null}', '2026-11-22 03:36:00'),
(31, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhr0qc6hghdjazxvmxkqd', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-12-03 04:13:00'),
(32, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhr10pym31bb7vs3y9kcc', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-11-13 04:50:00'),
(33, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhr10pym31bb7vs3y9kcc', '127.0.0.1', '{\"reason\":null}', '2026-11-13 04:50:00'),
(34, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhr1vnbxynyn8231h7j6k', '127.0.0.1', '{\"status\":\"pending\",\"internal\":true}', '2026-11-20 05:27:00'),
(35, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhr1vnbxynyn8231h7j6k', '127.0.0.1', '{\"reason\":null}', '2026-11-20 05:27:00'),
(36, '01m8xxhmqnfph4zryrsydh5hna', 'payee.created', 'Payee', '01m8xxhr2mge69hgwqphp407xe', '127.0.0.1', '{\"status\":\"pending\",\"internal\":false}', '2026-11-25 06:04:00'),
(37, '01m8xxhmqnfph4zryrsydh5hna', 'payee.approved', 'Payee', '01m8xxhr2mge69hgwqphp407xe', '127.0.0.1', '{\"reason\":null}', '2026-11-25 06:04:00'),
(38, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhr3n50cz0h58gg03jh77', '127.0.0.1', '{\"reference\":\"BT-WWHRKKJBQ2\",\"amount_minor\":4550,\"status\":\"completed\"}', '2026-11-07 06:41:00'),
(39, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhr59nq1mjhwxqrvhz8ym', '127.0.0.1', '{\"reference\":\"BT-A7Z2QJNZB1\",\"amount_minor\":50000,\"status\":\"completed\"}', '2026-11-08 07:18:00'),
(40, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhr68rqvkrmgzmpma7q57', '127.0.0.1', '{\"reference\":\"BT-A5MVF4X3QR\",\"amount_minor\":12000,\"status\":\"pending\"}', '2026-11-11 07:55:00'),
(41, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.approved', 'Transaction', '01m8xxhr68rqvkrmgzmpma7q57', '127.0.0.1', '{\"reference\":\"BT-A5MVF4X3QR\",\"note\":\"Checked: payee and amount plausible\"}', '2026-11-11 08:37:00'),
(42, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhr7pam8rr5cmxbz956cy', '127.0.0.1', '{\"reference\":\"BT-N13VN08J4V\",\"amount_minor\":234000,\"status\":\"pending\"}', '2026-11-15 08:32:00'),
(43, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.approved', 'Transaction', '01m8xxhr7pam8rr5cmxbz956cy', '127.0.0.1', '{\"reference\":\"BT-N13VN08J4V\",\"note\":\"Checked: payee and amount plausible\"}', '2026-11-15 09:14:00'),
(44, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhr914gffswaq1eyjeqpj', '127.0.0.1', '{\"reference\":\"BT-NSXZHS6WN5\",\"amount_minor\":8000,\"status\":\"completed\"}', '2026-11-18 09:09:00'),
(45, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrahv6t677252tns3stc', '127.0.0.1', '{\"reference\":\"BT-EARSXJS04S\",\"amount_minor\":180000,\"status\":\"pending\"}', '2026-11-21 09:46:00'),
(46, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.approved', 'Transaction', '01m8xxhrahv6t677252tns3stc', '127.0.0.1', '{\"reference\":\"BT-EARSXJS04S\",\"note\":\"Checked: payee and amount plausible\"}', '2026-11-21 10:28:00'),
(47, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrcappcpkx10q84derbr', '127.0.0.1', '{\"reference\":\"BT-RHXBJ74DKM\",\"amount_minor\":3000,\"status\":\"completed\"}', '2026-11-23 10:23:00'),
(48, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrdvpzh068ayhcrmrspy', '127.0.0.1', '{\"reference\":\"BT-406HQ1N5A7\",\"amount_minor\":65000,\"status\":\"pending\"}', '2026-11-25 11:00:00'),
(49, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.approved', 'Transaction', '01m8xxhrdvpzh068ayhcrmrspy', '127.0.0.1', '{\"reference\":\"BT-406HQ1N5A7\",\"note\":\"Checked: payee and amount plausible\"}', '2026-11-25 11:42:00'),
(50, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrfc8j3ywfpza341x11h', '127.0.0.1', '{\"reference\":\"BT-CW6R3TGHH8\",\"amount_minor\":9500,\"status\":\"pending\"}', '2026-11-27 11:37:00'),
(51, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.rejected', 'Transaction', '01m8xxhrfc8j3ywfpza341x11h', '127.0.0.1', '{\"reference\":\"BT-CW6R3TGHH8\",\"reason\":\"Beneficiary name does not match the account holder\"}', '2026-11-27 12:19:00'),
(52, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrgmtfzs3f81zzh0yy3a', '127.0.0.1', '{\"reference\":\"BT-SSBJAJVHMQ\",\"amount_minor\":45000,\"status\":\"pending\"}', '2026-11-29 12:14:00'),
(53, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.approved', 'Transaction', '01m8xxhrgmtfzs3f81zzh0yy3a', '127.0.0.1', '{\"reference\":\"BT-SSBJAJVHMQ\",\"note\":\"Checked: payee and amount plausible\"}', '2026-11-29 12:56:00'),
(54, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrhy1347fcrtxdzf1wzs', '127.0.0.1', '{\"reference\":\"BT-6XYJRH29E4\",\"amount_minor\":30000,\"status\":\"pending\"}', '2026-12-01 02:51:00'),
(55, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.cancelled', 'Transaction', '01m8xxhrhy1347fcrtxdzf1wzs', '127.0.0.1', '{\"reference\":\"BT-6XYJRH29E4\",\"reason\":\"Cancelled by customer\"}', '2026-12-01 03:33:00'),
(56, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrjk7wfrc7e9k4wez4pf', '127.0.0.1', '{\"reference\":\"BT-54VT8ER0SQ\",\"amount_minor\":25000,\"status\":\"completed\"}', '2026-12-02 03:28:00'),
(57, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrkgsfy8mkpwvmxes84f', '127.0.0.1', '{\"reference\":\"BT-KAMQMZP89Y\",\"amount_minor\":125000,\"status\":\"pending\"}', '2026-12-03 04:05:00'),
(58, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrkt4cbgmnh8x82p0f1d', '127.0.0.1', '{\"reference\":\"BT-DC7P4N2TKB\",\"amount_minor\":24000,\"status\":\"pending\"}', '2026-12-03 04:42:00'),
(59, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrms8dkhgzsdszy5csqr', '127.0.0.1', '{\"reference\":\"BT-T3EEHYVAJT\",\"amount_minor\":1250000,\"status\":\"pending\"}', '2026-12-03 05:19:00'),
(60, '01m8xxhmqnfph4zryrsydh5hna', 'transaction.created', 'Transaction', '01m8xxhrn736m0ype4ww4b22rn', '127.0.0.1', '{\"reference\":\"BT-RFTE860BSB\",\"amount_minor\":150000,\"status\":\"pending\"}', '2026-12-03 05:56:00'),
(61, '01m8xxhmqnfph4zryrsydh5hna', 'card.requested', 'Card', '01m8xxhrngbm4fb9cyh90rvygt', '127.0.0.1', '{\"type\":\"physical\"}', '2026-11-12 06:33:00'),
(62, '01m8xxhmqnfph4zryrsydh5hna', 'card.issued', 'Card', '01m8xxhrngbm4fb9cyh90rvygt', '127.0.0.1', '{\"last4\":\"1227\"}', '2026-11-12 06:33:00'),
(63, '01m8xxhmqnfph4zryrsydh5hna', 'card.requested', 'Card', '01m8xxhrph1ajw1yxyrj5abqp1', '127.0.0.1', '{\"type\":\"physical\"}', '2026-11-17 07:10:00'),
(64, '01m8xxhmqnfph4zryrsydh5hna', 'card.issued', 'Card', '01m8xxhrph1ajw1yxyrj5abqp1', '127.0.0.1', '{\"last4\":\"0572\"}', '2026-11-17 07:10:00'),
(65, '01m8xxhmqnfph4zryrsydh5hna', 'card.activated', 'Card', '01m8xxhrph1ajw1yxyrj5abqp1', '127.0.0.1', NULL, '2026-11-17 07:10:00'),
(66, '01m8xxhmqnfph4zryrsydh5hna', 'card.requested', 'Card', '01m8xxhrqsakv4tty6jv5cphay', '127.0.0.1', '{\"type\":\"virtual\"}', '2026-12-03 06:36:59'),
(67, '01m8xxhmqnfph4zryrsydh5hna', 'auth.login', 'User', '01m8xxhmqnfph4zryrsydh5hna', '127.0.0.1', '{\"session_id\":\"01m8xznb56zbr2sg5yh2m9rhsn\",\"client\":\"mobile\"}', '2026-12-03 07:26:53'),
(68, '01m8xxhmyc2hvhq16krcwxt0g4', 'auth.login', 'User', '01m8xxhmyc2hvhq16krcwxt0g4', '127.0.0.1', '{\"session_id\":\"01m8xznbj4f63qg712e98mewze\",\"client\":\"mobile\"}', '2026-12-03 07:26:54'),
(69, '01m8xxhmqnfph4zryrsydh5hna', 'announcement.sent', 'Announcement', '01m8xznc5c8d7v2k7fdmcpbxdn', '127.0.0.1', '{\"title\":\"[Smoke test] Maintenance window\"}', '2026-12-03 07:26:54'),
(70, '01m8xxhmqnfph4zryrsydh5hna', 'announcement.deleted', 'Announcement', '01m8xxhrsc5xjf9253v4654bbd', '127.0.0.1', '{\"title\":\"SEPA Instant is live\"}', '2026-12-03 07:27:06'),
(71, NULL, 'announcement.deleted', 'Announcement', '01m8xznc5c8d7v2k7fdmcpbxdn', '127.0.0.1', '{\"title\":\"[Smoke test] Maintenance window\"}', '2026-12-03 07:29:22');

-- --------------------------------------------------------

--
-- Table structure for table `auth_sessions`
--

CREATE TABLE `auth_sessions` (
  `id` char(26) NOT NULL,
  `user_id` char(26) NOT NULL,
  `client` varchar(10) NOT NULL DEFAULT 'web',
  `device_name` varchar(120) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` datetime NOT NULL,
  `revoked_at` timestamp NULL DEFAULT NULL,
  `revoke_reason` varchar(40) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `auth_sessions`
--

INSERT INTO `auth_sessions` (`id`, `user_id`, `client`, `device_name`, `ip_address`, `user_agent`, `last_used_at`, `expires_at`, `revoked_at`, `revoke_reason`, `created_at`, `updated_at`) VALUES
('01m8xznb56zbr2sg5yh2m9rhsn', '01m8xxhmqnfph4zryrsydh5hna', 'mobile', 'Unknown client on Windows', '127.0.0.1', 'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-IN) WindowsPowerShell/5.1.26100.9818', '2026-12-03 07:26:53', '2027-01-02 12:56:53', NULL, NULL, '2026-12-03 07:26:53', '2026-12-03 07:26:53'),
('01m8xznbj4f63qg712e98mewze', '01m8xxhmyc2hvhq16krcwxt0g4', 'mobile', 'Unknown client on Windows', '127.0.0.1', 'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-IN) WindowsPowerShell/5.1.26100.9818', '2026-12-03 07:26:54', '2027-01-02 12:56:54', NULL, NULL, '2026-12-03 07:26:54', '2026-12-03 07:26:54');

-- --------------------------------------------------------

--
-- Table structure for table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cache`
--

INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('banktech_cache_4214688fec88dd09134228de857ef237', 'i:1;', 1796302673),
('banktech_cache_4214688fec88dd09134228de857ef237:timer', 'i:1796302673;', 1796302673),
('banktech_cache_853f8c3cbdf907ea3e352005ea15a14f', 'i:8;', 1796302674),
('banktech_cache_853f8c3cbdf907ea3e352005ea15a14f:timer', 'i:1796302674;', 1796302674),
('banktech_cache_92f560c29f3e98301738afe18cfced6a', 'i:1;', 1796302673),
('banktech_cache_92f560c29f3e98301738afe18cfced6a:timer', 'i:1796302673;', 1796302673),
('banktech_cache_banktech.settings', 'a:0:{}', 2109343080),
('banktech_cache_c307be678a9792b74d8fd944bd01d0fd', 'i:1;', 1796305851),
('banktech_cache_c307be678a9792b74d8fd944bd01d0fd:timer', 'i:1796305851;', 1796305851),
('banktech_cache_e2128a2a636a476a377b02b0b3e55fdd', 'i:2;', 1796302673),
('banktech_cache_e2128a2a636a476a377b02b0b3e55fdd:timer', 'i:1796302673;', 1796302673),
('banktech_cache_f72e3eafd9e0c286c8dc2138057309ed', 'i:8;', 1796302674),
('banktech_cache_f72e3eafd9e0c286c8dc2138057309ed:timer', 'i:1796302674;', 1796302674);

-- --------------------------------------------------------

--
-- Table structure for table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `cards`
--

CREATE TABLE `cards` (
  `id` char(26) NOT NULL,
  `user_id` char(26) NOT NULL,
  `account_id` char(26) NOT NULL,
  `type` varchar(10) NOT NULL,
  `network` varchar(12) NOT NULL DEFAULT 'visa',
  `cardholder_name` varchar(26) NOT NULL,
  `pan_encrypted` text DEFAULT NULL,
  `pan_fingerprint` char(64) DEFAULT NULL,
  `pan_last4` char(4) DEFAULT NULL,
  `cvv_encrypted` text DEFAULT NULL,
  `expiry_month` tinyint(3) UNSIGNED DEFAULT NULL,
  `expiry_year` smallint(5) UNSIGNED DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'requested',
  `design` varchar(20) NOT NULL DEFAULT 'aurora',
  `daily_limit_minor` bigint(20) UNSIGNED NOT NULL DEFAULT 200000,
  `online_payments` tinyint(1) NOT NULL DEFAULT 1,
  `contactless` tinyint(1) NOT NULL DEFAULT 1,
  `requested_at` timestamp NULL DEFAULT NULL,
  `decided_by` char(26) DEFAULT NULL,
  `issued_at` timestamp NULL DEFAULT NULL,
  `decision_reason` varchar(255) DEFAULT NULL,
  `frozen_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cards`
--

INSERT INTO `cards` (`id`, `user_id`, `account_id`, `type`, `network`, `cardholder_name`, `pan_encrypted`, `pan_fingerprint`, `pan_last4`, `cvv_encrypted`, `expiry_month`, `expiry_year`, `status`, `design`, `daily_limit_minor`, `online_payments`, `contactless`, `requested_at`, `decided_by`, `issued_at`, `decision_reason`, `frozen_at`, `created_at`, `updated_at`) VALUES
('01m8xxhmyzgexrce8q5mzhck02', '01m8xxhmyc2hvhq16krcwxt0g4', '01m8xxhmydxd2agtqqp48wjthr', 'virtual', 'visa', 'LENA SCHMIDT', 'eyJpdiI6InMxSlNZUDREdnNoSDdRUkh6VUg2OXc9PSIsInZhbHVlIjoiTzI1MTF3aDNRMVJBTWtQZlhTU3F3MVBCS0Z3UTl6KzZKenh5ZFdrZ3Q2UT0iLCJtYWMiOiJmMzFhZDE5NjdjODNlOTdmZjhkYmE0YzkyMjg1ZjMxMjM5YTkyY2EyYWJiY2JmZDM0YjEwYWIwMzhkN2RkZjA5IiwidGFnIjoiIn0=', '48a67022e9904b833d546ff256aa70fcd9eea98f009358e01a8a850903e06412', '4308', 'eyJpdiI6Im4zSTRqT2JxczYxUTBsbTVGY2NkWEE9PSIsInZhbHVlIjoibW5MR0M2OGtGOUpYVDFYVUR4WHNqQT09IiwibWFjIjoiNmMwZDIzZTI0ODBiNWZkM2Q2ZTczZDYyOWVjOTM2NmEzM2MxZjc1NzlmYmIzYTA0OTg5YzRhNjhmZTAwMDQyZiIsInRhZyI6IiJ9', 11, 2030, 'active', 'aurora', 200000, 1, 1, '2026-11-03 03:44:00', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-03 03:44:00', NULL, NULL, '2026-11-03 03:44:00', '2026-11-03 03:44:00'),
('01m8xxhpagcn48t97kdve4wz0d', '01m8xxhp9yckeas4mzm5bafjp9', '01m8xxhp9z8z6dy301hb8drhfr', 'virtual', 'visa', 'JONAS WEBER', 'eyJpdiI6InBoeFA3MW9lR3RDSG1RajZyZzNXWmc9PSIsInZhbHVlIjoiNnF6bklwbEVVV2VBKzlkZ3FGTmVSR1hDL2VOSmZsK2NlbmdzRDQxV1l2MD0iLCJtYWMiOiJiNWQyNmE2YjVlZjcwN2NmMzgwMWFmNmEwYjVjZGU0MjUyMzU4NjRlZjBjM2QwOTM0Mjk5MTU2YzQ4MThjMWE4IiwidGFnIjoiIn0=', 'e002149ec1f7bedafffb64d19cb756542f866786a8925cfabb22babdd1310f02', '2326', 'eyJpdiI6IjkrWktaOTNtVTNWZHJiaXBHQmEzQmc9PSIsInZhbHVlIjoiT2dQVXM5Y2ZvVmc5aUYvRndHYWtPQT09IiwibWFjIjoiNmZlOGRmMGVhMGYyYjVlNWRlNjUwZWQwYTA5ZjZkZTBlMjkwOGY5MzQ1YWI3MWE0ZTE2MGNlYWVhNGJmOWI2NiIsInRhZyI6IiJ9', 11, 2030, 'active', 'aurora', 200000, 1, 1, '2026-11-04 04:21:00', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-04 04:21:00', NULL, NULL, '2026-11-04 04:21:00', '2026-11-04 04:21:00'),
('01m8xxhrngbm4fb9cyh90rvygt', '01m8xxhmyc2hvhq16krcwxt0g4', '01m8xxhmydxd2agtqqp48wjthr', 'physical', 'visa', 'LENA SCHMIDT', 'eyJpdiI6IjFXc1FRYUI0dE5JNHcwWUR5bHJWamc9PSIsInZhbHVlIjoiOGx1anR2dGpUY1VaQUliYXNjWlR2anZrczA4OTdSZkx1ZnV6eDlhcFFzND0iLCJtYWMiOiIzY2VjYWQ3Yjk4OTk3NDNiYWM4MTc5YzA3YTQ0MGYyOWQ4YmRmMzllNDUxYTlmN2UzNTJkZWY1YjYwZTQ2ODU3IiwidGFnIjoiIn0=', '18d6f9cbb8aac238089d1c31fea85125f2b51ffcfd8d597a17e8ed10fb287204', '1227', 'eyJpdiI6ImRpVmJvaHl6dHdzdzdGVm1PNG1EYUE9PSIsInZhbHVlIjoiR2tMUkRWOUhybE5GbnpuanZnbUo2Zz09IiwibWFjIjoiODY2MTY2ZDI2MTZhMjNjZDM5MWY4Yjg5MDVkNjM1YjlkMjVlZGYxMGNmMGQyNThmZTk3MjI0NjExNDM5Zjk4ZiIsInRhZyI6IiJ9', 11, 2030, 'shipped', 'midnight', 200000, 1, 1, '2026-11-12 06:33:00', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-12 06:33:00', NULL, NULL, '2026-11-12 06:33:00', '2026-11-12 06:33:00'),
('01m8xxhrph1ajw1yxyrj5abqp1', '01m8xxhpjzjar4g2chqtz2jsre', '01m8xxhpk0966603ghgysn5xna', 'physical', 'visa', 'MIA FISCHER', 'eyJpdiI6IjZRUjkzeUxtL2QvcFhUU2tIenFvSEE9PSIsInZhbHVlIjoic2FhY3VJU0x2ZTlTcWJ0dmJEeFhDeENLbnhMYUYyZDRvTkRKZFdCdzVUaz0iLCJtYWMiOiIxYTcyNjI0YjkwMGRmYzFmNmUzODBiZjNhNTk4NjgzMzEzZjAxMzBkZmNhYmMwYzBiZjM5OGZmMmRiNTUxY2FkIiwidGFnIjoiIn0=', '8a8ab14e5b3fa7c832f453a1d152d744ed6d7c0340ca79637a47be11da607947', '0572', 'eyJpdiI6InlxQXVEYUs1eE9hbzFkZFJWK0FFZ1E9PSIsInZhbHVlIjoiYlBVcldnVVJlNFRXaXo1UVl5U1VsUT09IiwibWFjIjoiNjk3ZGJkMzhlOTI2ZGZkMTM1MGM3ODVkYjIyZGRhMTFiNzMyY2VmOWQ0NmRmYmUzNDFjY2NlMDQ0Y2JmNzQyZCIsInRhZyI6IiJ9', 11, 2030, 'active', 'glacier', 200000, 1, 1, '2026-11-17 07:10:00', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-17 07:10:00', NULL, NULL, '2026-11-17 07:10:00', '2026-11-17 07:10:00'),
('01m8xxhrqsakv4tty6jv5cphay', '01m8xxhptg55z30ptfj85adq83', '01m8xxhpthbgbhja2v6fbc1rrc', 'virtual', 'visa', 'LUCAS MOREAU', NULL, NULL, NULL, NULL, NULL, NULL, 'requested', 'sunset', 200000, 1, 1, '2026-12-03 06:36:59', NULL, NULL, NULL, NULL, '2026-12-03 06:36:59', '2026-12-03 06:36:59');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` char(26) NOT NULL,
  `name` varchar(120) NOT NULL,
  `email` varchar(255) NOT NULL,
  `subject` varchar(160) NOT NULL,
  `message` text NOT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `subject`, `message`, `ip_address`, `read_at`, `created_at`, `updated_at`) VALUES
('01m8xxhs6w65vnb7kbjh2z7qtq', 'Paul Becker', 'paul.becker@example.de', 'Business account for a GbR?', 'Hello, can a GbR (civil-law partnership) open a business account with you, or only GmbH/UG companies?', '127.0.0.1', NULL, '2026-12-03 06:49:59', '2026-12-03 06:49:59'),
('01m8xxhs6zy49cmdftkcsfnmay', 'Clara Jensen', 'clara@example.dk', 'Press enquiry', 'I am writing an article about European neobanks and would love a short interview with your team.', '127.0.0.1', NULL, '2026-12-03 06:49:59', '2026-12-03 06:49:59');

-- --------------------------------------------------------

--
-- Table structure for table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `fee_rules`
--

CREATE TABLE `fee_rules` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `transaction_type` varchar(20) NOT NULL,
  `flat_minor` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `percent_bp` smallint(5) UNSIGNED NOT NULL DEFAULT 0,
  `min_minor` int(10) UNSIGNED DEFAULT NULL,
  `max_minor` int(10) UNSIGNED DEFAULT NULL,
  `updated_by` char(26) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `fee_rules`
--

INSERT INTO `fee_rules` (`id`, `transaction_type`, `flat_minor`, `percent_bp`, `min_minor`, `max_minor`, `updated_by`, `created_at`, `updated_at`) VALUES
(1, 'internal_transfer', 0, 0, NULL, NULL, NULL, '2026-12-03 06:49:54', '2026-12-03 06:49:54'),
(2, 'sepa', 100, 0, NULL, NULL, NULL, '2026-12-03 06:49:54', '2026-12-03 06:49:54'),
(3, 'sepa_instant', 250, 0, NULL, NULL, NULL, '2026-12-03 06:49:54', '2026-12-03 06:49:54'),
(4, 'swift', 1500, 10, 1500, 15000, NULL, '2026-12-03 06:49:55', '2026-12-03 06:49:55');

-- --------------------------------------------------------

--
-- Table structure for table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `ledger_entries`
--

CREATE TABLE `ledger_entries` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `journal_id` char(26) NOT NULL,
  `transaction_id` char(26) DEFAULT NULL,
  `account_id` char(26) NOT NULL,
  `amount_minor` bigint(20) NOT NULL,
  `balance_after_minor` bigint(20) NOT NULL,
  `entry_type` varchar(20) NOT NULL,
  `memo` varchar(140) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ledger_entries`
--

INSERT INTO `ledger_entries` (`id`, `journal_id`, `transaction_id`, `account_id`, `amount_minor`, `balance_after_minor`, `entry_type`, `memo`, `created_at`) VALUES
(1, '01M8XXHQPNSPJA68729BVSNTJR', '01m8xxhqpnspja68729bvsntjq', '01m8xxhmf0xw2bbqyxgyfy44gy', -325000, -325000, 'deposit', 'BT-0SV3W721X3', '2026-11-05 06:49:00'),
(2, '01M8XXHQPNSPJA68729BVSNTJR', '01m8xxhqpnspja68729bvsntjq', '01m8xxhmydxd2agtqqp48wjthr', 325000, 325000, 'deposit', 'BT-0SV3W721X3', '2026-11-05 06:49:00'),
(3, '01M8XXHQQF78GRSGFJXB0WJ2TP', '01m8xxhqqehka14mjyf2k2xsjg', '01m8xxhmf0xw2bbqyxgyfy44gy', -325000, -650000, 'deposit', 'BT-R8DJABV5SX', '2026-11-19 07:26:00'),
(4, '01M8XXHQQF78GRSGFJXB0WJ2TP', '01m8xxhqqehka14mjyf2k2xsjg', '01m8xxhmydxd2agtqqp48wjthr', 325000, 650000, 'deposit', 'BT-R8DJABV5SX', '2026-11-19 07:26:00'),
(5, '01M8XXHQRAJ989RR0DZ0PCKWHJ', '01m8xxhqr9nys1j9n4mqs4862d', '01m8xxhmf0xw2bbqyxgyfy44gy', -325000, -975000, 'deposit', 'BT-P6QGR5F0JB', '2026-12-02 08:03:00'),
(6, '01M8XXHQRAJ989RR0DZ0PCKWHJ', '01m8xxhqr9nys1j9n4mqs4862d', '01m8xxhmydxd2agtqqp48wjthr', 325000, 975000, 'deposit', 'BT-P6QGR5F0JB', '2026-12-02 08:03:00'),
(7, '01M8XXHQS23VZS44CQNJR32NW5', '01m8xxhqs18y5zk792d1q1ebw5', '01m8xxhmf0xw2bbqyxgyfy44gy', -280000, -1255000, 'deposit', 'BT-G50F88WBSV', '2026-11-06 08:40:00'),
(8, '01M8XXHQS23VZS44CQNJR32NW5', '01m8xxhqs18y5zk792d1q1ebw5', '01m8xxhp9z8z6dy301hb8drhfr', 280000, 280000, 'deposit', 'BT-G50F88WBSV', '2026-11-06 08:40:00'),
(9, '01M8XXHQT0TJ01363BVJT6BZQJ', '01m8xxhqt0tj01363bvjt6bzqh', '01m8xxhmf0xw2bbqyxgyfy44gy', -1850000, -3105000, 'deposit', 'BT-4S9KNFDFEG', '2026-11-07 09:17:00'),
(10, '01M8XXHQT0TJ01363BVJT6BZQJ', '01m8xxhqt0tj01363bvjt6bzqh', '01m8xxhpk0966603ghgysn5xna', 1850000, 1850000, 'deposit', 'BT-4S9KNFDFEG', '2026-11-07 09:17:00'),
(11, '01M8XXHQTVYNA2ZDJGV88SQ7HH', '01m8xxhqtt7xd1p9esvnfnveqe', '01m8xxhmf0xw2bbqyxgyfy44gy', -210000, -3315000, 'deposit', 'BT-32R91S1VF3', '2026-11-14 09:54:00'),
(12, '01M8XXHQTVYNA2ZDJGV88SQ7HH', '01m8xxhqtt7xd1p9esvnfnveqe', '01m8xxhpthbgbhja2v6fbc1rrc', 210000, 210000, 'deposit', 'BT-32R91S1VF3', '2026-11-14 09:54:00'),
(13, '01M8XXHQVJCY2SYCCVRH21AYS0', '01m8xxhqvjcy2syccvrh21ayrz', '01m8xxhmf0xw2bbqyxgyfy44gy', -640000, -3955000, 'deposit', 'BT-C8PJJ8TJCF', '2026-11-24 10:31:00'),
(14, '01M8XXHQVJCY2SYCCVRH21AYS0', '01m8xxhqvjcy2syccvrh21ayrz', '01m8xxhpk0966603ghgysn5xna', 640000, 2490000, 'deposit', 'BT-C8PJJ8TJCF', '2026-11-24 10:31:00'),
(15, '01M8XXHR3R8QF458TNS469B3JQ', '01m8xxhr3n50cz0h58gg03jh77', '01m8xxhmydxd2agtqqp48wjthr', -4550, 970450, 'payment', 'BT-WWHRKKJBQ2', '2026-11-07 06:41:00'),
(16, '01M8XXHR3R8QF458TNS469B3JQ', '01m8xxhr3qz151y0yt2xj28jef', '01m8xxhp9z8z6dy301hb8drhfr', 4550, 284550, 'transfer_in', 'BT-WWHRKKJBQ2', '2026-11-07 06:41:00'),
(17, '01M8XXHR5BVNDTZYAHFBR7FF9Q', '01m8xxhr59nq1mjhwxqrvhz8ym', '01m8xxhmydxd2agtqqp48wjthr', -50000, 920450, 'payment', 'BT-A7Z2QJNZB1', '2026-11-08 07:18:00'),
(18, '01M8XXHR5BVNDTZYAHFBR7FF9Q', '01m8xxhr5a6hnrd10gv1dab1hz', '01m8xxhqp465w31vx12243c9r8', 50000, 50000, 'transfer_in', 'BT-A7Z2QJNZB1', '2026-11-08 07:18:00'),
(19, '01M8XXHR6NGMNPVV9VXTADG7XS', '01m8xxhr68rqvkrmgzmpma7q57', '01m8xxhmydxd2agtqqp48wjthr', -12100, 908350, 'payment', 'BT-A5MVF4X3QR', '2026-11-11 08:37:00'),
(20, '01M8XXHR6NGMNPVV9VXTADG7XS', '01m8xxhr68rqvkrmgzmpma7q57', '01m8xxhmeseffe53qke9xk7gtg', 12000, 12000, 'settlement', 'BT-A5MVF4X3QR', '2026-11-11 08:37:00'),
(21, '01M8XXHR6NGMNPVV9VXTADG7XS', '01m8xxhr68rqvkrmgzmpma7q57', '01m8xxhmejw5rp0kh98yewjfbf', 100, 100, 'fee', 'BT-A5MVF4X3QR', '2026-11-11 08:37:00'),
(22, '01M8XXHR81YEKGERE8WZVXWX9S', '01m8xxhr7pam8rr5cmxbz956cy', '01m8xxhpk0966603ghgysn5xna', -234100, 2255900, 'payment', 'BT-N13VN08J4V', '2026-11-15 09:14:00'),
(23, '01M8XXHR81YEKGERE8WZVXWX9S', '01m8xxhr7pam8rr5cmxbz956cy', '01m8xxhmeseffe53qke9xk7gtg', 234000, 246000, 'settlement', 'BT-N13VN08J4V', '2026-11-15 09:14:00'),
(24, '01M8XXHR81YEKGERE8WZVXWX9S', '01m8xxhr7pam8rr5cmxbz956cy', '01m8xxhmejw5rp0kh98yewjfbf', 100, 200, 'fee', 'BT-N13VN08J4V', '2026-11-15 09:14:00'),
(25, '01M8XXHR914GFFSWAQ1EYJEQPK', '01m8xxhr914gffswaq1eyjeqpj', '01m8xxhmydxd2agtqqp48wjthr', -8250, 900100, 'payment', 'BT-NSXZHS6WN5', '2026-11-18 09:09:00'),
(26, '01M8XXHR914GFFSWAQ1EYJEQPK', '01m8xxhr914gffswaq1eyjeqpj', '01m8xxhmeseffe53qke9xk7gtg', 8000, 254000, 'settlement', 'BT-NSXZHS6WN5', '2026-11-18 09:09:00'),
(27, '01M8XXHR914GFFSWAQ1EYJEQPK', '01m8xxhr914gffswaq1eyjeqpj', '01m8xxhmejw5rp0kh98yewjfbf', 250, 450, 'fee', 'BT-NSXZHS6WN5', '2026-11-18 09:09:00'),
(28, '01M8XXHRAXNZ12FPR6K2PR6A11', '01m8xxhrahv6t677252tns3stc', '01m8xxhpk0966603ghgysn5xna', -180000, 2075900, 'payment', 'BT-EARSXJS04S', '2026-11-21 10:28:00'),
(29, '01M8XXHRAXNZ12FPR6K2PR6A11', '01m8xxhraxnz12fpr6k2pr6a10', '01m8xxhpthbgbhja2v6fbc1rrc', 180000, 390000, 'transfer_in', 'BT-EARSXJS04S', '2026-11-21 10:28:00'),
(30, '01M8XXHRCCQWG6Z4521PBN690K', '01m8xxhrcappcpkx10q84derbr', '01m8xxhp9z8z6dy301hb8drhfr', -3000, 281550, 'payment', 'BT-RHXBJ74DKM', '2026-11-23 10:23:00'),
(31, '01M8XXHRCCQWG6Z4521PBN690K', '01m8xxhrcbz8t8jcs60jbvn841', '01m8xxhmydxd2agtqqp48wjthr', 3000, 903100, 'transfer_in', 'BT-RHXBJ74DKM', '2026-11-23 10:23:00'),
(32, '01M8XXHRE6YRJA4MH1H0PT4MGC', '01m8xxhrdvpzh068ayhcrmrspy', '01m8xxhmydxd2agtqqp48wjthr', -66565, 836535, 'payment', 'BT-406HQ1N5A7', '2026-11-25 11:42:00'),
(33, '01M8XXHRE6YRJA4MH1H0PT4MGC', '01m8xxhrdvpzh068ayhcrmrspy', '01m8xxhmew3t3sxpndvrq2b32m', 65000, 65000, 'settlement', 'BT-406HQ1N5A7', '2026-11-25 11:42:00'),
(34, '01M8XXHRE6YRJA4MH1H0PT4MGC', '01m8xxhrdvpzh068ayhcrmrspy', '01m8xxhmejw5rp0kh98yewjfbf', 1565, 2015, 'fee', 'BT-406HQ1N5A7', '2026-11-25 11:42:00'),
(35, '01M8XXHRGZPQG485TM9CQEEG5M', '01m8xxhrgmtfzs3f81zzh0yy3a', '01m8xxhpk0966603ghgysn5xna', -45100, 2030800, 'payment', 'BT-SSBJAJVHMQ', '2026-11-29 12:56:00'),
(36, '01M8XXHRGZPQG485TM9CQEEG5M', '01m8xxhrgmtfzs3f81zzh0yy3a', '01m8xxhmeseffe53qke9xk7gtg', 45000, 299000, 'settlement', 'BT-SSBJAJVHMQ', '2026-11-29 12:56:00'),
(37, '01M8XXHRGZPQG485TM9CQEEG5M', '01m8xxhrgmtfzs3f81zzh0yy3a', '01m8xxhmejw5rp0kh98yewjfbf', 100, 2115, 'fee', 'BT-SSBJAJVHMQ', '2026-11-29 12:56:00'),
(38, '01M8XXHRJNG717M9C6WKZ2KMJW', '01m8xxhrjk7wfrc7e9k4wez4pf', '01m8xxhmydxd2agtqqp48wjthr', -25000, 811535, 'payment', 'BT-54VT8ER0SQ', '2026-12-02 03:28:00'),
(39, '01M8XXHRJNG717M9C6WKZ2KMJW', '01m8xxhrjmrkgxesg6jh8rcdah', '01m8xxhqp465w31vx12243c9r8', 25000, 75000, 'transfer_in', 'BT-54VT8ER0SQ', '2026-12-02 03:28:00');

-- --------------------------------------------------------

--
-- Table structure for table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_12_03_000100_create_auth_tables', 1),
(5, '2026_12_03_000200_create_registration_requests_table', 1),
(6, '2026_12_03_000300_create_banking_tables', 1),
(7, '2026_12_03_000400_create_admin_tables', 1),
(8, '2026_12_03_000500_create_support_tables', 1);

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `type` varchar(255) NOT NULL,
  `notifiable_type` varchar(255) NOT NULL,
  `notifiable_id` char(26) NOT NULL,
  `data` text NOT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `type`, `notifiable_type`, `notifiable_id`, `data`, `read_at`, `created_at`, `updated_at`) VALUES
('0560a006-c0b4-492c-af4e-a20af92a2361', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"45,50 EUR to Jonas Weber has been sent (BT-WWHRKKJBQ2).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr3n50cz0h58gg03jh77\"}', NULL, '2026-11-07 06:41:00', '2026-11-07 06:41:00'),
('07e0d8c1-be5f-458f-b880-1cf8bd87a8dc', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"250,00 EUR to Lena Schmidt has been sent (BT-54VT8ER0SQ).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrjk7wfrc7e9k4wez4pf\"}', NULL, '2026-12-02 03:28:00', '2026-12-02 03:28:00'),
('0b6a992a-843b-4905-8aa2-eb444197ebdb', 'card', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"card\",\"title\":\"Your card is on its way\",\"body\":\"Your card ending 0572 has been posted. Activate it in the app when it arrives.\",\"level\":\"success\",\"link\":\"\\/app\\/cards\"}', NULL, '2026-11-17 07:10:00', '2026-11-17 07:10:00'),
('11f4ed8b-f942-4376-888b-569de525ba7d', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"500,00 EUR to Lena Schmidt has been sent (BT-A7Z2QJNZB1).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr59nq1mjhwxqrvhz8ym\"}', NULL, '2026-11-08 07:18:00', '2026-11-08 07:18:00'),
('13b57daa-362d-48d4-ab9a-3ca1b96d5196', 'transaction', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"transaction\",\"title\":\"Money received\",\"body\":\"You received 45,50 EUR from Lena Schmidt.\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr3qz151y0yt2xj28jef\"}', NULL, '2026-11-07 06:41:00', '2026-11-07 06:41:00'),
('1724b103-35f7-4be2-bbac-8e71eb2879bb', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Money received\",\"body\":\"You received 30,00 EUR from Jonas Weber.\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrcbz8t8jcs60jbvn841\"}', NULL, '2026-11-23 10:23:00', '2026-11-23 10:23:00'),
('1b1bacc5-7611-5f6a-96e8-22ce1d9cc4e1', 'announcement', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"announcement\",\"title\":\"SEPA Instant is live\",\"body\":\"Send euros to any SEPA bank in seconds, 24\\/7, up to 100,000 EUR per payment. Choose \\\"SEPA Instant\\\" when you send money.\",\"level\":\"success\",\"link\":null,\"announcement_id\":\"01m8xzsw8dx0jaq2fzjyaf9vdn\"}', NULL, '2026-11-28 10:15:00', '2026-11-28 10:15:00'),
('1c0c9036-6f4d-4603-99ce-5821a6b3c5c5', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"80,00 EUR to Sophie Martin has been sent (BT-NSXZHS6WN5).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr914gffswaq1eyjeqpj\"}', NULL, '2026-11-18 09:09:00', '2026-11-18 09:09:00'),
('23c98890-6c28-4280-b565-73dc45f8f6e8', 'payee', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Lucas Moreau.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhr1vnbxynyn8231h7j6k\"}', NULL, '2026-11-20 05:27:00', '2026-11-20 05:27:00'),
('25b68527-7acf-4d00-80af-6b9d73e70325', 'ticket', 'App\\Models\\User', '01m8xxhmqnfph4zryrsydh5hna', '{\"kind\":\"ticket\",\"title\":\"New support ticket\",\"body\":\"TK-JQWQB9: When will my physical card arrive?\",\"level\":\"info\",\"link\":\"\\/admin\\/tickets?id=01m8xxhrr21010n6x8kmn6z4a5\"}', NULL, '2026-12-01 08:24:00', '2026-12-01 08:24:00'),
('2d46a65d-23c9-4840-96ea-11940c298325', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"3.250,00 EUR was credited to your account (BT-0SV3W721X3).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqpnspja68729bvsntjq\"}', NULL, '2026-11-05 06:49:00', '2026-11-05 06:49:00'),
('35d8f0d8-373c-4621-a0b3-d6634390da33', 'payee', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Lena Schmidt.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhqzxyrame8k89jyqz0ag\"}', NULL, '2026-11-22 03:36:00', '2026-11-22 03:36:00'),
('3bb2183a-1dda-4286-9def-c0602366d28d', 'ticket', 'App\\Models\\User', '01m8xxhmqnfph4zryrsydh5hna', '{\"kind\":\"ticket\",\"title\":\"New support ticket\",\"body\":\"TK-R54ZQ3: How long does a payee review take?\",\"level\":\"info\",\"link\":\"\\/admin\\/tickets?id=01m8xxhrs2bn4makyr4bky4d7v\"}', NULL, '2026-12-03 06:22:59', '2026-12-03 06:22:59'),
('4a4203ab-2ada-4306-8dc9-ab2337d7108e', 'transaction', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"1.800,00 EUR to Lucas Moreau has been sent (BT-EARSXJS04S).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrahv6t677252tns3stc\"}', NULL, '2026-11-21 10:28:00', '2026-11-21 10:28:00'),
('4b315e8c-200c-43e6-8acb-9e86bf999fd2', 'welcome', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"welcome\",\"title\":\"Welcome to BankTech\",\"body\":\"Your account is open. Set your transaction PIN to start sending money.\",\"level\":\"success\",\"link\":\"\\/app\"}', NULL, '2026-11-13 05:35:00', '2026-11-13 05:35:00'),
('597e94f3-fe74-5f92-94c4-825187dc0368', 'announcement', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"announcement\",\"title\":\"SEPA Instant is live\",\"body\":\"Send euros to any SEPA bank in seconds, 24\\/7, up to 100,000 EUR per payment. Choose \\\"SEPA Instant\\\" when you send money.\",\"level\":\"success\",\"link\":null,\"announcement_id\":\"01m8xzsw8dx0jaq2fzjyaf9vdn\"}', NULL, '2026-11-28 10:15:00', '2026-11-28 10:15:00'),
('5ec8f731-5cfa-4776-abb7-c1a001d98db6', 'transaction', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"6.400,00 EUR was credited to your account (BT-C8PJJ8TJCF).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqvjcy2syccvrh21ayrz\"}', NULL, '2026-11-24 10:31:00', '2026-11-24 10:31:00'),
('60787f7a-5daf-40c0-9847-799aeb26a82f', 'transaction', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"transaction\",\"title\":\"Money received\",\"body\":\"You received 1.800,00 EUR from Nordlicht Studio GmbH.\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhraxnz12fpr6k2pr6a10\"}', NULL, '2026-11-21 10:28:00', '2026-11-21 10:28:00'),
('6d5ef212-85a3-41ea-84e7-9b75d0290afb', 'payee', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Sophie Martin.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhr2mge69hgwqphp407xe\"}', NULL, '2026-11-25 06:04:00', '2026-11-25 06:04:00'),
('6e5a9904-d3cd-480f-b0a3-a1d45ec19b9e', 'card', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"card\",\"title\":\"Your card is ready\",\"body\":\"Your virtual card ending 2326 is active and ready to use.\",\"level\":\"success\",\"link\":\"\\/app\\/cards\"}', NULL, '2026-11-04 04:21:00', '2026-11-04 04:21:00'),
('6fe728bf-3a62-46f9-93d6-605143b4b0ec', 'transaction', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"transaction\",\"title\":\"Payment rejected\",\"body\":\"Your payment of 95,00 EUR to Sophie Martin was rejected and the funds released. Reason: Beneficiary name does not match the account holder\",\"level\":\"danger\",\"link\":\"\\/app\\/transactions?id=01m8xxhrfc8j3ywfpza341x11h\"}', NULL, '2026-11-27 12:19:00', '2026-11-27 12:19:00'),
('7e4d48c5-57d4-446e-869e-9355ffd08eb3', 'payee', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Druckerei Berlin GmbH.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhr10pym31bb7vs3y9kcc\"}', NULL, '2026-11-13 04:50:00', '2026-11-13 04:50:00'),
('82322a18-d80f-4ac3-acd4-7678ad124d22', 'welcome', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"welcome\",\"title\":\"Welcome to BankTech\",\"body\":\"Your account is open. Set your transaction PIN to start sending money.\",\"level\":\"success\",\"link\":\"\\/app\"}', NULL, '2026-11-03 03:44:00', '2026-11-03 03:44:00'),
('85cc0e18-03a9-5cd2-aacb-68fb28a42545', 'announcement', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"announcement\",\"title\":\"SEPA Instant is live\",\"body\":\"Send euros to any SEPA bank in seconds, 24\\/7, up to 100,000 EUR per payment. Choose \\\"SEPA Instant\\\" when you send money.\",\"level\":\"success\",\"link\":null,\"announcement_id\":\"01m8xzsw8dx0jaq2fzjyaf9vdn\"}', NULL, '2026-11-28 10:15:00', '2026-11-28 10:15:00'),
('86567795-cc6b-4ede-9d9b-353b1f9febc4', 'payee', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Acme Supplies Inc..\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhqz4prcs31vannbpykac\"}', NULL, '2026-11-30 02:59:00', '2026-11-30 02:59:00'),
('88a5fe0c-3c4f-4e10-9456-2d20b45447ae', 'transaction', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"450,00 EUR to Druckerei Berlin GmbH has been sent (BT-SSBJAJVHMQ).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrgmtfzs3f81zzh0yy3a\"}', NULL, '2026-11-29 12:56:00', '2026-11-29 12:56:00'),
('8db38463-771d-4204-bda9-510931c9e5f7', 'welcome', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"welcome\",\"title\":\"Welcome to BankTech\",\"body\":\"Your account is open. Set your transaction PIN to start sending money.\",\"level\":\"success\",\"link\":\"\\/app\"}', NULL, '2026-11-04 04:21:00', '2026-11-04 04:21:00'),
('8e6b68c2-ed6e-4aa2-b0b0-cb632412ab10', 'transaction', 'App\\Models\\User', '01m8xxhptg55z30ptfj85adq83', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"2.100,00 EUR was credited to your account (BT-32R91S1VF3).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqtt7xd1p9esvnfnveqe\"}', NULL, '2026-11-14 09:54:00', '2026-11-14 09:54:00'),
('954ffdfc-880d-4079-aab5-e7c1633ef52e', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"3.250,00 EUR was credited to your account (BT-P6QGR5F0JB).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqr9nys1j9n4mqs4862d\"}', NULL, '2026-12-02 08:03:00', '2026-12-02 08:03:00'),
('95b2530e-8c76-4946-9ed8-b2353f868e13', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"3.250,00 EUR was credited to your account (BT-R8DJABV5SX).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqqehka14mjyf2k2xsjg\"}', NULL, '2026-11-19 07:26:00', '2026-11-19 07:26:00'),
('990bd92e-46a0-431e-a770-5a17e5cf8685', 'payee', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Sophie Martin.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhqxetf5hp6yknb1rs2bg\"}', NULL, '2026-11-09 11:45:00', '2026-11-09 11:45:00'),
('997b0700-fa3e-45d8-97b8-57e1cb2ef5b6', 'welcome', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"welcome\",\"title\":\"Welcome to BankTech\",\"body\":\"Your account is open. Set your transaction PIN to start sending money.\",\"level\":\"success\",\"link\":\"\\/app\"}', NULL, '2026-11-06 04:58:00', '2026-11-06 04:58:00'),
('9adde313-271c-4ce6-aad0-164404195f19', 'transaction', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"30,00 EUR to Lena Schmidt has been sent (BT-RHXBJ74DKM).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrcappcpkx10q84derbr\"}', NULL, '2026-11-23 10:23:00', '2026-11-23 10:23:00'),
('a5001ba8-8b34-43e6-9af5-2937b6ead784', 'ticket', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"ticket\",\"title\":\"Reply on TK-JQWQB9\",\"body\":\"BankTech support answered: \\\"Hi Lena, your card was posted on 11 Nov with Deutsche Post. Delivery can take up to 15 business days; if it has not arri...\\\"\",\"level\":\"info\",\"link\":\"\\/app\\/support\\/01m8xxhrr21010n6x8kmn6z4a5\"}', NULL, '2026-12-01 08:10:00', '2026-12-01 08:10:00'),
('a97103b5-33ba-4842-ad74-c1144be8d935', 'payee', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Jonas Weber.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhqws912r6pxrrbkcp39x\"}', NULL, '2026-11-06 11:08:00', '2026-11-06 11:08:00'),
('ae6fb6a7-64aa-4b2f-a805-85be3a56f962', 'transaction', 'App\\Models\\User', '01m8xxhp9yckeas4mzm5bafjp9', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"2.800,00 EUR was credited to your account (BT-G50F88WBSV).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqs18y5zk792d1q1ebw5\"}', NULL, '2026-11-06 08:40:00', '2026-11-06 08:40:00'),
('b08a697b-bc70-4332-af98-908f3f76a41f', 'transaction', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"transaction\",\"title\":\"Deposit received\",\"body\":\"18.500,00 EUR was credited to your account (BT-4S9KNFDFEG).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhqt0tj01363bvjt6bzqh\"}', NULL, '2026-11-07 09:17:00', '2026-11-07 09:17:00'),
('b5f25058-477c-405d-97a2-eda58c98a1b4', 'card', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"card\",\"title\":\"Your card is on its way\",\"body\":\"Your card ending 1227 has been posted. Activate it in the app when it arrives.\",\"level\":\"success\",\"link\":\"\\/app\\/cards\"}', NULL, '2026-11-12 06:33:00', '2026-11-12 06:33:00'),
('c78a70ad-8556-47b7-8a2c-299aede99387', 'transaction', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"2.340,00 EUR to Druckerei Berlin GmbH has been sent (BT-N13VN08J4V).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr7pam8rr5cmxbz956cy\"}', NULL, '2026-11-15 09:14:00', '2026-11-15 09:14:00'),
('c858e204-e281-488d-9362-8cc324ca7a62', 'payee', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"payee\",\"title\":\"Payee approved\",\"body\":\"You can now send money to Mehmet Yilmaz.\",\"level\":\"success\",\"link\":\"\\/app\\/send?payee=01m8xxhqy9wh1h2z7wemgfvrpf\"}', NULL, '2026-11-21 12:22:00', '2026-11-21 12:22:00'),
('ca7d1e3a-1403-57cd-b96d-2745be4a41c7', 'announcement', 'App\\Models\\User', '01m8xxhpjzjar4g2chqtz2jsre', '{\"kind\":\"announcement\",\"title\":\"SEPA Instant is live\",\"body\":\"Send euros to any SEPA bank in seconds, 24\\/7, up to 100,000 EUR per payment. Choose \\\"SEPA Instant\\\" when you send money.\",\"level\":\"success\",\"link\":null,\"announcement_id\":\"01m8xzsw8dx0jaq2fzjyaf9vdn\"}', NULL, '2026-11-28 10:15:00', '2026-11-28 10:15:00'),
('d9cca187-6a8b-4ebc-b58d-b1f6f9e17128', 'card', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"card\",\"title\":\"Your card is ready\",\"body\":\"Your virtual card ending 4308 is active and ready to use.\",\"level\":\"success\",\"link\":\"\\/app\\/cards\"}', NULL, '2026-11-03 03:44:00', '2026-11-03 03:44:00'),
('db35d861-6efc-41b7-bfc3-a02af6a826f4', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"650,00 EUR to Mehmet Yilmaz has been sent (BT-406HQ1N5A7).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhrdvpzh068ayhcrmrspy\"}', NULL, '2026-11-25 11:42:00', '2026-11-25 11:42:00'),
('eb6718ee-8ea1-4a94-9f90-2001c3aaca34', 'transaction', 'App\\Models\\User', '01m8xxhmyc2hvhq16krcwxt0g4', '{\"kind\":\"transaction\",\"title\":\"Payment sent\",\"body\":\"120,00 EUR to Sophie Martin has been sent (BT-A5MVF4X3QR).\",\"level\":\"success\",\"link\":\"\\/app\\/transactions?id=01m8xxhr68rqvkrmgzmpma7q57\"}', NULL, '2026-11-11 08:37:00', '2026-11-11 08:37:00');

-- --------------------------------------------------------

--
-- Table structure for table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `payees`
--

CREATE TABLE `payees` (
  `id` char(26) NOT NULL,
  `user_id` char(26) NOT NULL,
  `type` varchar(20) NOT NULL DEFAULT 'individual',
  `name` varchar(140) NOT NULL,
  `nickname` varchar(60) DEFAULT NULL,
  `iban` varchar(34) DEFAULT NULL,
  `account_number` varchar(34) DEFAULT NULL,
  `bic` varchar(11) DEFAULT NULL,
  `country` char(2) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `internal_account_id` char(26) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `reviewed_by` char(26) DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `deleted_at` timestamp NULL DEFAULT NULL,
  `active_iban` varchar(34) GENERATED ALWAYS AS (case when `deleted_at` is null then `iban` end) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payees`
--

INSERT INTO `payees` (`id`, `user_id`, `type`, `name`, `nickname`, `iban`, `account_number`, `bic`, `country`, `email`, `internal_account_id`, `status`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`, `updated_at`, `deleted_at`) VALUES
('01m8xxhqws912r6pxrrbkcp39x', '01m8xxhmyc2hvhq16krcwxt0g4', 'individual', 'Jonas Weber', NULL, 'DE97500509996729685724', NULL, 'BTECDEFFXXX', 'DE', NULL, '01m8xxhp9z8z6dy301hb8drhfr', 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-06 11:08:00', NULL, '2026-11-06 11:08:00', '2026-11-06 11:08:00', NULL),
('01m8xxhqxetf5hp6yknb1rs2bg', '01m8xxhmyc2hvhq16krcwxt0g4', 'individual', 'Sophie Martin', 'Flatmate', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, NULL, 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-09 11:45:00', NULL, '2026-11-09 11:45:00', '2026-11-09 11:45:00', NULL),
('01m8xxhqy9wh1h2z7wemgfvrpf', '01m8xxhmyc2hvhq16krcwxt0g4', 'individual', 'Mehmet Yilmaz', 'Brother', 'TR330006100519786457841326', NULL, 'TGBATRISXXX', 'TR', NULL, NULL, 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-21 12:22:00', NULL, '2026-11-21 12:22:00', '2026-11-21 12:22:00', NULL),
('01m8xxhqz4prcs31vannbpykac', '01m8xxhmyc2hvhq16krcwxt0g4', 'business', 'Acme Supplies Inc.', NULL, NULL, '000123456789', 'CHASUS33', 'US', NULL, NULL, 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-30 02:59:00', NULL, '2026-11-30 02:59:00', '2026-11-30 02:59:00', NULL),
('01m8xxhqzxyrame8k89jyqz0ag', '01m8xxhp9yckeas4mzm5bafjp9', 'individual', 'Lena Schmidt', NULL, 'DE28500509995337838913', NULL, 'BTECDEFFXXX', 'DE', NULL, '01m8xxhmydxd2agtqqp48wjthr', 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-22 03:36:00', NULL, '2026-11-22 03:36:00', '2026-11-22 03:36:00', NULL),
('01m8xxhr0qc6hghdjazxvmxkqd', '01m8xxhp9yckeas4mzm5bafjp9', 'individual', 'Anna Gruber', NULL, 'AT611904300234573201', NULL, NULL, 'AT', NULL, NULL, 'pending', NULL, NULL, NULL, '2026-12-03 04:13:00', '2026-12-03 04:13:00', NULL),
('01m8xxhr10pym31bb7vs3y9kcc', '01m8xxhpjzjar4g2chqtz2jsre', 'business', 'Druckerei Berlin GmbH', NULL, 'DE89370400440532013000', NULL, NULL, 'DE', NULL, NULL, 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-13 04:50:00', NULL, '2026-11-13 04:50:00', '2026-11-13 04:50:00', NULL),
('01m8xxhr1vnbxynyn8231h7j6k', '01m8xxhpjzjar4g2chqtz2jsre', 'individual', 'Lucas Moreau', 'Freelance designer', 'DE04500509996599798481', NULL, 'BTECDEFFXXX', 'DE', NULL, '01m8xxhpthbgbhja2v6fbc1rrc', 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-20 05:27:00', NULL, '2026-11-20 05:27:00', '2026-11-20 05:27:00', NULL),
('01m8xxhr2mge69hgwqphp407xe', '01m8xxhptg55z30ptfj85adq83', 'individual', 'Sophie Martin', NULL, 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, NULL, 'active', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-25 06:04:00', NULL, '2026-11-25 06:04:00', '2026-11-25 06:04:00', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `refresh_tokens`
--

CREATE TABLE `refresh_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `session_id` char(26) NOT NULL,
  `token_hash` char(64) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `refresh_tokens`
--

INSERT INTO `refresh_tokens` (`id`, `session_id`, `token_hash`, `expires_at`, `used_at`, `created_at`) VALUES
(1, '01m8xznb56zbr2sg5yh2m9rhsn', '4ba637a0a42e1575ad6f95b20ab044fe419382dd94207d9d5bba53c24fd4f9d2', '2026-12-10 12:56:53', NULL, '2026-12-03 07:26:53'),
(2, '01m8xznbj4f63qg712e98mewze', '5b6d430ac3035c40e195b9f965fa81be9675b30a1a5700e1462c3b222576d15b', '2026-12-10 12:56:54', NULL, '2026-12-03 07:26:54');

-- --------------------------------------------------------

--
-- Table structure for table `registration_requests`
--

CREATE TABLE `registration_requests` (
  `id` char(26) NOT NULL,
  `reference` varchar(20) NOT NULL,
  `type` varchar(20) NOT NULL,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `date_of_birth` date NOT NULL,
  `nationality` char(2) NOT NULL,
  `street` varchar(160) NOT NULL,
  `postal_code` varchar(16) NOT NULL,
  `city` varchar(80) NOT NULL,
  `country` char(2) NOT NULL,
  `business_name` varchar(160) DEFAULT NULL,
  `registration_number` varchar(40) DEFAULT NULL,
  `vat_number` varchar(20) DEFAULT NULL,
  `id_document_type` varchar(20) NOT NULL,
  `id_document_number` text NOT NULL,
  `id_document_path` varchar(255) NOT NULL,
  `id_document_mime` varchar(60) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` varchar(255) DEFAULT NULL,
  `reviewed_by` char(26) DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `user_id` char(26) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `pending_email` varchar(255) GENERATED ALWAYS AS (case when `status` = 'pending' then `email` end) STORED
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `registration_requests`
--

INSERT INTO `registration_requests` (`id`, `reference`, `type`, `first_name`, `last_name`, `email`, `phone`, `date_of_birth`, `nationality`, `street`, `postal_code`, `city`, `country`, `business_name`, `registration_number`, `vat_number`, `id_document_type`, `id_document_number`, `id_document_path`, `id_document_mime`, `password_hash`, `status`, `ip_address`, `user_agent`, `reviewed_by`, `reviewed_at`, `user_id`, `created_at`, `updated_at`) VALUES
('01M8XXHMQS4F2SBNS9ZZP270V6', 'REG-N6W5B3SR', 'individual', 'Lena', 'Schmidt', 'lena@banktech.test', '+4915112345678', '1993-04-17', 'DE', 'Torstraße 112', '10119', 'Berlin', 'DE', NULL, NULL, NULL, 'passport', 'eyJpdiI6IjBDbGk2Unp0SWRzbHVMc2I3MmFrYlE9PSIsInZhbHVlIjoiYzZoZ21yM3BPRDFsYTY4TGdna0hjUT09IiwibWFjIjoiYjFjNmYxMjg4OTBhZGFhMGY5MDlhOWIxZjk4OTY1ZDgxOWI0NzQ1OWJlOGIxOGI0Njg2ZTY0MWY3M2I2MGJlNyIsInRhZyI6IiJ9', 'registrations/01M8XXHMQS4F2SBNS9ZZP270V6/id-document.pdf', 'application/pdf', '', 'approved', '127.0.0.1', 'DemoSeeder', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-03 03:44:00', '01m8xxhmyc2hvhq16krcwxt0g4', '2026-11-03 03:44:00', '2026-11-03 03:44:00'),
('01M8XXHP3ETVYMJXDWMT1CA0CD', 'REG-1VPJSS5D', 'individual', 'Jonas', 'Weber', 'jonas@banktech.test', '+436641234567', '1988-11-02', 'AT', 'Mariahilfer Straße 45', '1060', 'Wien', 'AT', NULL, NULL, NULL, 'passport', 'eyJpdiI6IkZTOXJwVHBiNDBOVmdtc0xmTWNWdVE9PSIsInZhbHVlIjoiaTJEOWJLYWMwcHZzeEJaS1RrTzFLZz09IiwibWFjIjoiN2I5MTg2NjIwNzljNjY3YWY2MDBlZTAxZTVlM2Y1ODc0ZWIxYzBjMTA4MDIyM2UyZDQ3NDRmZTE1ZTllNzJmMiIsInRhZyI6IiJ9', 'registrations/01M8XXHP3ETVYMJXDWMT1CA0CD/id-document.pdf', 'application/pdf', '', 'approved', '127.0.0.1', 'DemoSeeder', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-04 04:21:00', '01m8xxhp9yckeas4mzm5bafjp9', '2026-11-04 04:21:00', '2026-11-04 04:21:00'),
('01M8XXHPC94ZKZWASYVVV95E53', 'REG-9595E1P2', 'business', 'Mia', 'Fischer', 'mia@nordlicht.test', '+4940123456789', '1985-06-23', 'DE', 'Große Elbstraße 68', '22767', 'Hamburg', 'DE', 'Nordlicht Studio GmbH', 'HRB 182736', 'DE298374615', 'passport', 'eyJpdiI6ImJKS3ZhcExZNlNGUVZ3RlFpZk5IUEE9PSIsInZhbHVlIjoibFJsV0diSFd2SzlxR3ZUemN6U2Rkdz09IiwibWFjIjoiODkzMWI0NDIyYWNiZDBkNGQ3ODUzNWU3MmFkYTc4N2UxM2JmNzRjYmUzODI4NzJlMzJlNjg3ZDcwNTJjM2U4YSIsInRhZyI6IiJ9', 'registrations/01M8XXHPC94ZKZWASYVVV95E53/id-document.pdf', 'application/pdf', '', 'approved', '127.0.0.1', 'DemoSeeder', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-06 04:58:00', '01m8xxhpjzjar4g2chqtz2jsre', '2026-11-06 04:58:00', '2026-11-06 04:58:00'),
('01M8XXHPKX88CTNMGE0F8FY6S8', 'REG-F67TKR1E', 'individual', 'Lucas', 'Moreau', 'lucas@banktech.test', '+33612345678', '1996-02-09', 'FR', '18 Rue Oberkampf', '75011', 'Paris', 'FR', NULL, NULL, NULL, 'passport', 'eyJpdiI6IlAycyt1ZVFEa0lNNDV0VDdESDU0Y1E9PSIsInZhbHVlIjoiNzZKU0ZBSU5Gbk1CY0l3UkJiQzdGQT09IiwibWFjIjoiMGY3Yzg3ZDJhNTRlOTgzMGUzOWJlNWJlNWY0NzZkMmFjMWJjOTE0ZWJjYzg1NzljNmRiNTQxYjU5NjAyZjY0NyIsInRhZyI6IiJ9', 'registrations/01M8XXHPKX88CTNMGE0F8FY6S8/id-document.pdf', 'application/pdf', '', 'approved', '127.0.0.1', 'DemoSeeder', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-13 05:35:00', '01m8xxhptg55z30ptfj85adq83', '2026-11-13 05:35:00', '2026-11-13 05:35:00'),
('01M8XXHRSYVA7EF8RZSDFR6WMB', 'REG-GD9AQ448', 'individual', 'Emma', 'Rossi', 'emma.rossi@example.it', '+393471234567', '1999-08-14', 'IT', 'Via Torino 42', '20123', 'Milano', 'IT', NULL, NULL, NULL, 'passport', 'eyJpdiI6InBsZnZoZW9XL2ZYTlc3MGRiMlVmQXc9PSIsInZhbHVlIjoieUQreW8vR00rRE1RbnZySE9TaFJuZz09IiwibWFjIjoiZGJhNWY0NjJhNzQ4MWJkMWM4NzRmNmMxMWE0YzJmMjM0Zjk1NDM5YmRlMTZiMTEyNjk1YjY1YWIzZmQ1MGMxMyIsInRhZyI6IiJ9', 'registrations/01M8XXHRSYVA7EF8RZSDFR6WMB/id-document.pdf', 'application/pdf', '$2y$12$PMdQwiOmMpj2GUxnzfvkwO/bi17zy./fsXRNYEggI1nsJz40MVcLe', 'pending', '127.0.0.1', 'DemoSeeder', NULL, NULL, NULL, '2026-12-03 06:21:59', '2026-12-03 06:21:59'),
('01M8XXHS0CZJYABKWA2G3KQ5WH', 'REG-0VY5WWFD', 'business', 'Kristjan', 'Tamm', 'kristjan@balticwave.example', '+3725123456', '1990-01-30', 'EE', 'Telliskivi 60a', '10412', 'Tallinn', 'EE', 'Baltic Wave OÜ', '16483920', NULL, 'passport', 'eyJpdiI6IlRBcm5HWmZRakRPeWlMbFRidmlOTUE9PSIsInZhbHVlIjoiLzRJNlVMekhWVlp6ZTRBbVBQZjZHZz09IiwibWFjIjoiYTQ4MWM1YzMzMWM4YjAxNzQzNzQyOTA4MjI2NGUyOTYxM2I5MGJiODRhZjQ0MTk0NThhZTYwNzZlYjRlMWVmNSIsInRhZyI6IiJ9', 'registrations/01M8XXHS0CZJYABKWA2G3KQ5WH/id-document.pdf', 'application/pdf', '$2y$12$j.92uJTSMDCZwK56Oc8Zm.NoBAAiwmm8ohpVZIOB8nKGaVI7yeUHa', 'pending', '127.0.0.1', 'DemoSeeder', NULL, NULL, NULL, '2026-12-03 06:33:59', '2026-12-03 06:33:59');

-- --------------------------------------------------------

--
-- Table structure for table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` varchar(26) DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `sessions`
--

INSERT INTO `sessions` (`id`, `user_id`, `ip_address`, `user_agent`, `payload`, `last_activity`) VALUES
('4TfapK2Sq5cXoBlzsnBCJLy9FdUBl4HKVS3u2U0t', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoiblczTmpLd1g5Z3VjSzE0UFJ1SUl6M1ZLN085N1pzWlBhMTJDSHBZVCI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6MjE6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMSI7czo1OiJyb3V0ZSI7czozOiJzcGEiO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1796305214),
('EPvXz6AsFqSCNhI6viAL9PTm5iIg7z7A7MB4Qmxa', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-IN) WindowsPowerShell/5.1.26100.9818', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoiaGdHUEs3QjVaaldoRkJwczB4YjN1ckVKTzhEdHp2cmlwbkU3SmRsUSI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6MjE6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMSI7czo1OiJyb3V0ZSI7czozOiJzcGEiO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1796302612),
('FOhFZbe0DEyxG0EaEsuNQNqvQ4XiYYEVJQbC22kw', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.148.0 Chrome/150.0.7871.250 Electron/43.8.10 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoicmZYQkJ2cFBuajFabDdTYTYzdTYzTWFURllYSExnbnp3U3lybHJHTSI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6MjE6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMSI7czo1OiJyb3V0ZSI7czozOiJzcGEiO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1796305108),
('Kly6mHd7j4JmAMB0VVY0TxlC0ZlrUS5pRfMWEcMW', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoickg0am1ZcnpRNFFKcXNxSmpjRmxuRTdhSk52WW1YSXBUNktINHVndiI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6MjE6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMSI7czo1OiJyb3V0ZSI7czozOiJzcGEiO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1796305791),
('lA0sLsGsh6X6dOGy3hbOEUX4hp6ma2bsWEe4IGlW', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-IN) WindowsPowerShell/5.1.26100.9818', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoiWmdsc2hPd0RNMVlXSmNMVkF2QzFYQWRwRmRXNnRoMjA4RGtyZ2FpYSI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6MzM6Imh0dHA6Ly8xMjcuMC4wLjE6ODAwMS9hcHAvc3VwcG9ydCI7czo1OiJyb3V0ZSI7czozOiJzcGEiO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1796302613);

-- --------------------------------------------------------

--
-- Table structure for table `settings`
--

CREATE TABLE `settings` (
  `key` varchar(60) NOT NULL,
  `value` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`value`)),
  `updated_by` char(26) DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `support_tickets`
--

CREATE TABLE `support_tickets` (
  `id` char(26) NOT NULL,
  `reference` varchar(16) NOT NULL,
  `user_id` char(26) NOT NULL,
  `subject` varchar(160) NOT NULL,
  `category` varchar(20) NOT NULL,
  `priority` varchar(10) NOT NULL DEFAULT 'normal',
  `status` varchar(12) NOT NULL DEFAULT 'open',
  `transaction_id` char(26) DEFAULT NULL,
  `last_reply_at` timestamp NULL DEFAULT NULL,
  `last_reply_by` varchar(10) DEFAULT NULL,
  `closed_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `support_tickets`
--

INSERT INTO `support_tickets` (`id`, `reference`, `user_id`, `subject`, `category`, `priority`, `status`, `transaction_id`, `last_reply_at`, `last_reply_by`, `closed_at`, `created_at`, `updated_at`) VALUES
('01m8xxhrr21010n6x8kmn6z4a5', 'TK-JQWQB9', '01m8xxhmyc2hvhq16krcwxt0g4', 'When will my physical card arrive?', 'card', 'normal', 'answered', NULL, '2026-12-01 08:10:00', 'staff', NULL, '2026-12-01 08:24:00', '2026-12-01 08:10:00'),
('01m8xxhrs2bn4makyr4bky4d7v', 'TK-R54ZQ3', '01m8xxhp9yckeas4mzm5bafjp9', 'How long does a payee review take?', 'payment', 'high', 'open', NULL, '2026-12-03 06:22:59', 'customer', NULL, '2026-12-03 06:22:59', '2026-12-03 06:22:59');

-- --------------------------------------------------------

--
-- Table structure for table `ticket_messages`
--

CREATE TABLE `ticket_messages` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `ticket_id` char(26) NOT NULL,
  `author_id` char(26) DEFAULT NULL,
  `is_staff` tinyint(1) NOT NULL DEFAULT 0,
  `body` text NOT NULL,
  `attachment_path` varchar(255) DEFAULT NULL,
  `attachment_name` varchar(160) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ticket_messages`
--

INSERT INTO `ticket_messages` (`id`, `ticket_id`, `author_id`, `is_staff`, `body`, `attachment_path`, `attachment_name`, `created_at`) VALUES
(1, '01m8xxhrr21010n6x8kmn6z4a5', '01m8xxhmyc2hvhq16krcwxt0g4', 0, 'Hi! I ordered a physical card about three weeks ago and it shows as shipped, but it has not arrived yet. Can you check the delivery status?', NULL, NULL, '2026-12-01 08:24:00'),
(2, '01m8xxhrr21010n6x8kmn6z4a5', '01m8xxhmqnfph4zryrsydh5hna', 1, 'Hi Lena, your card was posted on 11 Nov with Deutsche Post. Delivery can take up to 15 business days; if it has not arrived by Friday we will block it and send a replacement free of charge.', NULL, NULL, '2026-12-01 08:10:00'),
(3, '01m8xxhrs2bn4makyr4bky4d7v', '01m8xxhp9yckeas4mzm5bafjp9', 0, 'I added Anna Gruber as a payee this morning and need to pay her rent share before the 5th. How long does the review usually take?', NULL, NULL, '2026-12-03 06:22:59');

-- --------------------------------------------------------

--
-- Table structure for table `transactions`
--

CREATE TABLE `transactions` (
  `id` char(26) NOT NULL,
  `reference` varchar(24) NOT NULL,
  `account_id` char(26) NOT NULL,
  `user_id` char(26) DEFAULT NULL,
  `type` varchar(20) NOT NULL,
  `direction` varchar(6) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `amount_minor` bigint(20) UNSIGNED NOT NULL,
  `fee_minor` bigint(20) UNSIGNED NOT NULL DEFAULT 0,
  `currency` char(3) NOT NULL DEFAULT 'EUR',
  `payee_id` char(26) DEFAULT NULL,
  `counterparty_name` varchar(140) DEFAULT NULL,
  `counterparty_iban` varchar(34) DEFAULT NULL,
  `counterparty_account_number` varchar(34) DEFAULT NULL,
  `counterparty_bic` varchar(11) DEFAULT NULL,
  `counterparty_country` char(2) DEFAULT NULL,
  `counterparty_account_id` char(26) DEFAULT NULL,
  `description` varchar(140) DEFAULT NULL,
  `purpose` varchar(40) DEFAULT NULL,
  `end_to_end_id` varchar(35) DEFAULT NULL,
  `idempotency_key` varchar(64) DEFAULT NULL,
  `request_hash` char(64) DEFAULT NULL,
  `document_path` varchar(255) DEFAULT NULL,
  `linked_transaction_id` char(26) DEFAULT NULL,
  `initiated_via` varchar(10) NOT NULL DEFAULT 'customer',
  `initiated_by` char(26) DEFAULT NULL,
  `decided_by` char(26) DEFAULT NULL,
  `decided_at` timestamp NULL DEFAULT NULL,
  `decision_reason` varchar(255) DEFAULT NULL,
  `completed_at` timestamp NULL DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `transactions`
--

INSERT INTO `transactions` (`id`, `reference`, `account_id`, `user_id`, `type`, `direction`, `status`, `amount_minor`, `fee_minor`, `currency`, `payee_id`, `counterparty_name`, `counterparty_iban`, `counterparty_account_number`, `counterparty_bic`, `counterparty_country`, `counterparty_account_id`, `description`, `purpose`, `end_to_end_id`, `idempotency_key`, `request_hash`, `document_path`, `linked_transaction_id`, `initiated_via`, `initiated_by`, `decided_by`, `decided_at`, `decision_reason`, `completed_at`, `metadata`, `created_at`, `updated_at`) VALUES
('01m8xxhqpnspja68729bvsntjq', 'BT-0SV3W721X3', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'deposit', 'in', 'completed', 325000, 0, 'EUR', NULL, 'Zalando SE', 'DE89370400440532013000', NULL, NULL, NULL, NULL, 'Salary November 2026', NULL, 'E2ETMF9YQ72CQQ5MKHG27VEK9F20SGGBH', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-05 06:49:00', NULL, '2026-11-05 06:49:00', NULL, '2026-11-05 06:49:00', '2026-11-05 06:49:00'),
('01m8xxhqqehka14mjyf2k2xsjg', 'BT-R8DJABV5SX', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'deposit', 'in', 'completed', 325000, 0, 'EUR', NULL, 'Zalando SE', 'DE89370400440532013000', NULL, NULL, NULL, NULL, 'Salary November 2026', NULL, 'E2E8WYR1MK5QWESHMQ5CWN5FHK0J4E5FK', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-19 07:26:00', NULL, '2026-11-19 07:26:00', NULL, '2026-11-19 07:26:00', '2026-11-19 07:26:00'),
('01m8xxhqr9nys1j9n4mqs4862d', 'BT-P6QGR5F0JB', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'deposit', 'in', 'completed', 325000, 0, 'EUR', NULL, 'Zalando SE', 'DE89370400440532013000', NULL, NULL, NULL, NULL, 'Salary December 2026', NULL, 'E2EPKMKQ48EC8ECGA48QA1H1S035VEP7V', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-12-02 08:03:00', NULL, '2026-12-02 08:03:00', NULL, '2026-12-02 08:03:00', '2026-12-02 08:03:00'),
('01m8xxhqs18y5zk792d1q1ebw5', 'BT-G50F88WBSV', '01m8xxhp9z8z6dy301hb8drhfr', '01m8xxhp9yckeas4mzm5bafjp9', 'deposit', 'in', 'completed', 280000, 0, 'EUR', NULL, 'Erste Bank AG', NULL, NULL, NULL, NULL, NULL, 'Gehalt', NULL, 'E2EQRFC9GF2HV03Q1R3BE3R6G4GTBF3QE', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-06 08:40:00', NULL, '2026-11-06 08:40:00', NULL, '2026-11-06 08:40:00', '2026-11-06 08:40:00'),
('01m8xxhqt0tj01363bvjt6bzqh', 'BT-4S9KNFDFEG', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'deposit', 'in', 'completed', 1850000, 0, 'EUR', NULL, 'Hapag Studio KG', 'DE89370400440532013000', NULL, NULL, NULL, NULL, 'Invoice NS-2026-031', NULL, 'E2EJP41YH012279BGD4ZJBZXB3R8CZ6M4', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-07 09:17:00', NULL, '2026-11-07 09:17:00', NULL, '2026-11-07 09:17:00', '2026-11-07 09:17:00'),
('01m8xxhqtt7xd1p9esvnfnveqe', 'BT-32R91S1VF3', '01m8xxhpthbgbhja2v6fbc1rrc', '01m8xxhptg55z30ptfj85adq83', 'deposit', 'in', 'completed', 210000, 0, 'EUR', NULL, 'Société Générale', 'FR7630006000011234567890189', NULL, NULL, NULL, NULL, 'Virement salaire', NULL, 'E2E2DWD4YD3JCXNMRMJ9BGHAVBR0QARZZ', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-14 09:54:00', NULL, '2026-11-14 09:54:00', NULL, '2026-11-14 09:54:00', '2026-11-14 09:54:00'),
('01m8xxhqvjcy2syccvrh21ayrz', 'BT-C8PJJ8TJCF', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'deposit', 'in', 'completed', 640000, 0, 'EUR', NULL, 'Elbe Media GmbH', NULL, NULL, NULL, NULL, NULL, 'Invoice NS-2026-044', NULL, 'E2EBDBD75ZKA0EGMKJWSAVKDNVPKPC7VF', NULL, NULL, NULL, NULL, 'admin', '01m8xxhmqnfph4zryrsydh5hna', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-24 10:31:00', NULL, '2026-11-24 10:31:00', NULL, '2026-11-24 10:31:00', '2026-11-24 10:31:00'),
('01m8xxhr3n50cz0h58gg03jh77', 'BT-WWHRKKJBQ2', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'out', 'completed', 4550, 0, 'EUR', '01m8xxhqws912r6pxrrbkcp39x', 'Jonas Weber', 'DE97500509996729685724', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhp9z8z6dy301hb8drhfr', 'Dinner split', NULL, NULL, '71036a59-e913-41e0-860b-9fec4288be04', '7862e19a9149e73e2f7689732a6da407633ee8a0365ef1d81d87d52f6966b903', NULL, '01m8xxhr3qz151y0yt2xj28jef', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-11-07 06:41:00', NULL, '2026-11-07 06:41:00', '2026-11-07 06:41:00'),
('01m8xxhr3qz151y0yt2xj28jef', 'BT-WAC9CM9SG5', '01m8xxhp9z8z6dy301hb8drhfr', '01m8xxhp9yckeas4mzm5bafjp9', 'internal_transfer', 'in', 'completed', 4550, 0, 'EUR', NULL, 'Lena Schmidt', 'DE28500509995337838913', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhmydxd2agtqqp48wjthr', 'Dinner split', NULL, NULL, NULL, NULL, NULL, '01m8xxhr3n50cz0h58gg03jh77', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-11-07 06:41:00', NULL, '2026-11-07 06:41:00', '2026-11-07 06:41:00'),
('01m8xxhr59nq1mjhwxqrvhz8ym', 'BT-A7Z2QJNZB1', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'out', 'completed', 50000, 0, 'EUR', NULL, 'Lena Schmidt', 'DE87500509996709537258', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhqp465w31vx12243c9r8', 'Monthly savings', NULL, NULL, 'b4231a67-d471-480e-ba78-739d061abcca', '53242caa9adcc5024fbf016dbdf03e5bf9df1d0e67adddfca2384d7b2680d2b0', NULL, '01m8xxhr5a6hnrd10gv1dab1hz', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-11-08 07:18:00', NULL, '2026-11-08 07:18:00', '2026-11-08 07:18:00'),
('01m8xxhr5a6hnrd10gv1dab1hz', 'BT-GRC2EBZTSP', '01m8xxhqp465w31vx12243c9r8', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'in', 'completed', 50000, 0, 'EUR', NULL, 'Lena Schmidt', 'DE28500509995337838913', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhmydxd2agtqqp48wjthr', 'Monthly savings', NULL, NULL, NULL, NULL, NULL, '01m8xxhr59nq1mjhwxqrvhz8ym', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-11-08 07:18:00', NULL, '2026-11-08 07:18:00', '2026-11-08 07:18:00'),
('01m8xxhr68rqvkrmgzmpma7q57', 'BT-A5MVF4X3QR', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'sepa', 'out', 'completed', 12000, 100, 'EUR', '01m8xxhqxetf5hp6yknb1rs2bg', 'Sophie Martin', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, 'Apartment deposit share', NULL, 'E2EYPASQRH1FMTEW384GZKBNV7RPC4CKT', '6a5c6185-e280-417b-930f-9ca8c661d5e8', '777a1b17dd83a1c94077b6674de0550675c94e6a0a91ad3f2957ee3fd596caa5', NULL, NULL, 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-11 08:37:00', 'Checked: payee and amount plausible', '2026-11-11 08:37:00', NULL, '2026-11-11 07:55:00', '2026-11-11 08:37:00'),
('01m8xxhr7pam8rr5cmxbz956cy', 'BT-N13VN08J4V', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'sepa', 'out', 'completed', 234000, 100, 'EUR', '01m8xxhr10pym31bb7vs3y9kcc', 'Druckerei Berlin GmbH', 'DE89370400440532013000', NULL, NULL, 'DE', NULL, 'Invoice 2026-118', NULL, 'E2EV82MRR0XJF21Z04AW1989QM8B3D8EM', '9d8d3f2e-bd8b-4ce5-9bd6-6d145bb01035', '177c378111895ea1aef6fa9322726564122a99b053468bbbb8fa480e338f5c31', NULL, NULL, 'customer', '01m8xxhpjzjar4g2chqtz2jsre', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-15 09:14:00', 'Checked: payee and amount plausible', '2026-11-15 09:14:00', NULL, '2026-11-15 08:32:00', '2026-11-15 09:14:00'),
('01m8xxhr914gffswaq1eyjeqpj', 'BT-NSXZHS6WN5', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'sepa_instant', 'out', 'completed', 8000, 250, 'EUR', '01m8xxhqxetf5hp6yknb1rs2bg', 'Sophie Martin', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, 'Concert tickets', NULL, 'E2E9WAWKTZ2QGXFEM3N78BJ784KSS0VBH', '091b7187-a227-4400-b8b5-bb86d051aa38', '662124b9c5a9cf1407c8704f9abd98aed1be760a0013d8f51205ee97d8df754c', NULL, NULL, 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-11-18 09:09:00', NULL, '2026-11-18 09:09:00', '2026-11-18 09:09:00'),
('01m8xxhrahv6t677252tns3stc', 'BT-EARSXJS04S', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'internal_transfer', 'out', 'completed', 180000, 0, 'EUR', '01m8xxhr1vnbxynyn8231h7j6k', 'Lucas Moreau', 'DE04500509996599798481', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhpthbgbhja2v6fbc1rrc', 'Freelance design work', NULL, NULL, '598db54b-8a7a-441a-9f27-97d661560c93', '14bca48bb1c12258e3865cad0ace2e9a13439fa4fb5beb9e7c42907459b429bd', NULL, '01m8xxhraxnz12fpr6k2pr6a10', 'customer', '01m8xxhpjzjar4g2chqtz2jsre', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-21 10:28:00', 'Checked: payee and amount plausible', '2026-11-21 10:28:00', NULL, '2026-11-21 09:46:00', '2026-11-21 10:28:00'),
('01m8xxhraxnz12fpr6k2pr6a10', 'BT-8DV6V8WEXQ', '01m8xxhpthbgbhja2v6fbc1rrc', '01m8xxhptg55z30ptfj85adq83', 'internal_transfer', 'in', 'completed', 180000, 0, 'EUR', NULL, 'Nordlicht Studio GmbH', 'DE95500509998492493241', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhpk0966603ghgysn5xna', 'Freelance design work', NULL, NULL, NULL, NULL, NULL, '01m8xxhrahv6t677252tns3stc', 'customer', '01m8xxhpjzjar4g2chqtz2jsre', NULL, NULL, NULL, '2026-11-21 10:28:00', NULL, '2026-11-21 10:28:00', '2026-11-21 10:28:00'),
('01m8xxhrcappcpkx10q84derbr', 'BT-RHXBJ74DKM', '01m8xxhp9z8z6dy301hb8drhfr', '01m8xxhp9yckeas4mzm5bafjp9', 'internal_transfer', 'out', 'completed', 3000, 0, 'EUR', '01m8xxhqzxyrame8k89jyqz0ag', 'Lena Schmidt', 'DE28500509995337838913', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhmydxd2agtqqp48wjthr', 'Thanks for the tickets', NULL, NULL, 'ff573409-680a-4341-82f7-be13fefbae72', '27efd68b4d2287b943ac82506b6c1ba8dcff05afc02d6b9e2b28ce854bb3cf7f', NULL, '01m8xxhrcbz8t8jcs60jbvn841', 'customer', '01m8xxhp9yckeas4mzm5bafjp9', NULL, NULL, NULL, '2026-11-23 10:23:00', NULL, '2026-11-23 10:23:00', '2026-11-23 10:23:00'),
('01m8xxhrcbz8t8jcs60jbvn841', 'BT-BPQ9G8F1NA', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'in', 'completed', 3000, 0, 'EUR', NULL, 'Jonas Weber', 'DE97500509996729685724', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhp9z8z6dy301hb8drhfr', 'Thanks for the tickets', NULL, NULL, NULL, NULL, NULL, '01m8xxhrcappcpkx10q84derbr', 'customer', '01m8xxhp9yckeas4mzm5bafjp9', NULL, NULL, NULL, '2026-11-23 10:23:00', NULL, '2026-11-23 10:23:00', '2026-11-23 10:23:00'),
('01m8xxhrdvpzh068ayhcrmrspy', 'BT-406HQ1N5A7', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'swift', 'out', 'completed', 65000, 1565, 'EUR', '01m8xxhqy9wh1h2z7wemgfvrpf', 'Mehmet Yilmaz', 'TR330006100519786457841326', NULL, 'TGBATRISXXX', 'TR', NULL, 'Family support', 'family_support', 'E2EZD1R8G93W5XD112MQRFQ5HN8211JXP', 'e3931757-8123-4629-87bb-336e6703dd51', '78312ec72ef7a0c579387a85a92161d4149a9891c0ec37f32ea6a59522f4f4c7', NULL, NULL, 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-25 11:42:00', 'Checked: payee and amount plausible', '2026-11-25 11:42:00', NULL, '2026-11-25 11:00:00', '2026-11-25 11:42:00'),
('01m8xxhrfc8j3ywfpza341x11h', 'BT-CW6R3TGHH8', '01m8xxhpthbgbhja2v6fbc1rrc', '01m8xxhptg55z30ptfj85adq83', 'sepa', 'out', 'rejected', 9500, 100, 'EUR', '01m8xxhr2mge69hgwqphp407xe', 'Sophie Martin', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, 'Shared groceries', NULL, 'E2EB092Y1QC84CRVJCYKT3G8NK2EMYY6C', '5637ea6e-76a8-4113-a038-b4c413ac112b', '9edf29f1f831735c03a035a0079d9167041585e30367c5361bb8812704ba26e7', NULL, NULL, 'customer', '01m8xxhptg55z30ptfj85adq83', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-27 12:19:00', 'Beneficiary name does not match the account holder', NULL, NULL, '2026-11-27 11:37:00', '2026-11-27 12:19:00'),
('01m8xxhrgmtfzs3f81zzh0yy3a', 'BT-SSBJAJVHMQ', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'sepa', 'out', 'completed', 45000, 100, 'EUR', '01m8xxhr10pym31bb7vs3y9kcc', 'Druckerei Berlin GmbH', 'DE89370400440532013000', NULL, NULL, 'DE', NULL, 'Paper stock', NULL, 'E2E1CKT7BXZFQTCEG30JSE7GRX8DSYJMD', '9ce5fb9f-e13f-4073-80f6-b2829e97e74c', '0c567967a0aa81e31c0a2fb55f0da715e78f9c682013f450c94fed7c782bfff0', NULL, NULL, 'customer', '01m8xxhpjzjar4g2chqtz2jsre', '01m8xxhmqnfph4zryrsydh5hna', '2026-11-29 12:56:00', 'Checked: payee and amount plausible', '2026-11-29 12:56:00', NULL, '2026-11-29 12:14:00', '2026-11-29 12:56:00'),
('01m8xxhrhy1347fcrtxdzf1wzs', 'BT-6XYJRH29E4', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'sepa', 'out', 'cancelled', 30000, 100, 'EUR', '01m8xxhqxetf5hp6yknb1rs2bg', 'Sophie Martin', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, 'Furniture', NULL, 'E2EPN85RQQCGMKQMFHBKH9BWE667EAKAM', '9ecd3ef6-80f3-4a47-85b7-d5619822c8e5', 'd91a80c8925553a3e809f0363405800a2a7e4486cb9d94d807befa76332b0413', NULL, NULL, 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', '01m8xxhmyc2hvhq16krcwxt0g4', '2026-12-01 03:33:00', 'Cancelled by customer', NULL, NULL, '2026-12-01 02:51:00', '2026-12-01 03:33:00'),
('01m8xxhrjk7wfrc7e9k4wez4pf', 'BT-54VT8ER0SQ', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'out', 'completed', 25000, 0, 'EUR', NULL, 'Lena Schmidt', 'DE87500509996709537258', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhqp465w31vx12243c9r8', 'Savings top-up', NULL, NULL, 'f2f87ea3-8989-4d95-a71c-c06eb89eea2f', '4efb318528e151e836086d74cb06af111cd3d033a40bbeae0f3f59ed46fa107c', NULL, '01m8xxhrjmrkgxesg6jh8rcdah', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-12-02 03:28:00', NULL, '2026-12-02 03:28:00', '2026-12-02 03:28:00'),
('01m8xxhrjmrkgxesg6jh8rcdah', 'BT-RN1NRBB918', '01m8xxhqp465w31vx12243c9r8', '01m8xxhmyc2hvhq16krcwxt0g4', 'internal_transfer', 'in', 'completed', 25000, 0, 'EUR', NULL, 'Lena Schmidt', 'DE28500509995337838913', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhmydxd2agtqqp48wjthr', 'Savings top-up', NULL, NULL, NULL, NULL, NULL, '01m8xxhrjk7wfrc7e9k4wez4pf', 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, '2026-12-02 03:28:00', NULL, '2026-12-02 03:28:00', '2026-12-02 03:28:00'),
('01m8xxhrkgsfy8mkpwvmxes84f', 'BT-KAMQMZP89Y', '01m8xxhmydxd2agtqqp48wjthr', '01m8xxhmyc2hvhq16krcwxt0g4', 'swift', 'out', 'pending', 125000, 1625, 'EUR', '01m8xxhqz4prcs31vannbpykac', 'Acme Supplies Inc.', NULL, '000123456789', 'CHASUS33', 'US', NULL, 'PO 7781 office chairs', 'goods', 'E2EH9FVBNB33W80YZ10N681W9W4N1T4GB', 'cc14de59-951b-473c-8d38-3a08ef2ebd9c', '54a426e6a4bd0155b97b4027372e046d30e77c5365e535269d23aca5cd8b87df', NULL, NULL, 'customer', '01m8xxhmyc2hvhq16krcwxt0g4', NULL, NULL, NULL, NULL, NULL, '2026-12-03 04:05:00', '2026-12-03 04:05:00'),
('01m8xxhrkt4cbgmnh8x82p0f1d', 'BT-DC7P4N2TKB', '01m8xxhpthbgbhja2v6fbc1rrc', '01m8xxhptg55z30ptfj85adq83', 'sepa', 'out', 'pending', 24000, 100, 'EUR', '01m8xxhr2mge69hgwqphp407xe', 'Sophie Martin', 'FR7630006000011234567890189', NULL, NULL, 'FR', NULL, 'Rent share December', NULL, 'E2E6JKWDRR5BG2AEPCM3CP3WHZBFQ0XED', 'feebac31-0882-4585-b775-747a0b581d21', '422fda8f4c9a988b7ec517fcfed4a251016001a022ef9637ff67509741b49d0a', NULL, NULL, 'customer', '01m8xxhptg55z30ptfj85adq83', NULL, NULL, NULL, NULL, NULL, '2026-12-03 04:42:00', '2026-12-03 04:42:00'),
('01m8xxhrms8dkhgzsdszy5csqr', 'BT-T3EEHYVAJT', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'sepa', 'out', 'pending', 1250000, 100, 'EUR', '01m8xxhr10pym31bb7vs3y9kcc', 'Druckerei Berlin GmbH', 'DE89370400440532013000', NULL, NULL, 'DE', NULL, 'Invoice 2026-131 annual print contract', NULL, 'E2ECNT34E667D4CJN878CPZFA86813QTM', '82b86817-0176-4eff-80da-df4a0efa4d9b', '9329817ca4e1d54f378790cb42e6d4ce3934d92b433024ae99e83f00e161b24e', 'payments/01m8xxhpjzjar4g2chqtz2jsre/0vcKbzl2t8MB3J9SwZ2j4DudQ26DnbhtVgLph6Ow.pdf', NULL, 'customer', '01m8xxhpjzjar4g2chqtz2jsre', NULL, NULL, NULL, NULL, NULL, '2026-12-03 05:19:00', '2026-12-03 05:19:00'),
('01m8xxhrn736m0ype4ww4b22rn', 'BT-RFTE860BSB', '01m8xxhpk0966603ghgysn5xna', '01m8xxhpjzjar4g2chqtz2jsre', 'internal_transfer', 'out', 'pending', 150000, 0, 'EUR', '01m8xxhr1vnbxynyn8231h7j6k', 'Lucas Moreau', 'DE04500509996599798481', NULL, 'BTECDEFFXXX', 'DE', '01m8xxhpthbgbhja2v6fbc1rrc', 'Advance for brand project', NULL, NULL, '43f39091-00af-460b-86c9-c3d254302c41', 'f2af0e0edf53f82112984b33704b581bf28245bbda85bf6a098bc8525dbf9434', NULL, NULL, 'customer', '01m8xxhpjzjar4g2chqtz2jsre', NULL, NULL, NULL, NULL, NULL, '2026-12-03 05:56:00', '2026-12-03 05:56:00');

-- --------------------------------------------------------

--
-- Table structure for table `used_action_tokens`
--

CREATE TABLE `used_action_tokens` (
  `jti` varchar(64) NOT NULL,
  `user_id` char(26) NOT NULL,
  `scope` varchar(40) NOT NULL,
  `expires_at` datetime NOT NULL,
  `used_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `used_action_tokens`
--

INSERT INTO `used_action_tokens` (`jti`, `user_id`, `scope`, `expires_at`, `used_at`) VALUES
('01M8XXHQWDESV1NQCWMN93FP9G', '01m8xxhmyc2hvhq16krcwxt0g4', 'payee', '2026-11-06 16:43:00', '2026-11-06 11:08:00'),
('01M8XXHQXDGEW6Q65CSRY3EDNG', '01m8xxhmyc2hvhq16krcwxt0g4', 'payee', '2026-11-09 17:20:00', '2026-11-09 11:45:00'),
('01M8XXHQY7K9743D263T4MHBHE', '01m8xxhmyc2hvhq16krcwxt0g4', 'payee', '2026-11-21 17:57:00', '2026-11-21 12:22:00'),
('01M8XXHQZ37AJWQAREB03ADXSA', '01m8xxhmyc2hvhq16krcwxt0g4', 'payee', '2026-11-30 08:34:00', '2026-11-30 02:59:00'),
('01M8XXHQZVFE46A1PXSDQNXZ7B', '01m8xxhp9yckeas4mzm5bafjp9', 'payee', '2026-11-22 09:11:00', '2026-11-22 03:36:00'),
('01M8XXHR0PQ4RK0YG3TP0EY333', '01m8xxhp9yckeas4mzm5bafjp9', 'payee', '2026-12-03 09:48:00', '2026-12-03 04:13:00'),
('01M8XXHR0ZXGX3XRYFZZGPBG5Z', '01m8xxhpjzjar4g2chqtz2jsre', 'payee', '2026-11-13 10:25:00', '2026-11-13 04:50:00'),
('01M8XXHR1SSE96J7K3T249KP14', '01m8xxhpjzjar4g2chqtz2jsre', 'payee', '2026-11-20 11:02:00', '2026-11-20 05:27:00'),
('01M8XXHR2K97K1TPARVJWK05RJ', '01m8xxhptg55z30ptfj85adq83', 'payee', '2026-11-25 11:39:00', '2026-11-25 06:04:00'),
('01M8XXHR3H9HATPCMCHH50B5KR', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-11-07 12:16:00', '2026-11-07 06:41:00'),
('01M8XXHR57Y5S2A58Y3V86G5GB', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-11-08 12:53:00', '2026-11-08 07:18:00'),
('01M8XXHR64AMGJ703JYS8CRNXD', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-11-11 13:30:00', '2026-11-11 07:55:00'),
('01M8XXHR7H6DSXPQMMMR19P1KS', '01m8xxhpjzjar4g2chqtz2jsre', 'payment', '2026-11-15 14:07:00', '2026-11-15 08:32:00'),
('01M8XXHR8YSKTQB2FRAE8WVS0P', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-11-18 14:44:00', '2026-11-18 09:09:00'),
('01M8XXHRAB24WZFE4MA4FG2MEP', '01m8xxhpjzjar4g2chqtz2jsre', 'payment', '2026-11-21 15:21:00', '2026-11-21 09:46:00'),
('01M8XXHRC5SZ724TXWM0T7S4SD', '01m8xxhp9yckeas4mzm5bafjp9', 'payment', '2026-11-23 15:58:00', '2026-11-23 10:23:00'),
('01M8XXHRDQJT3JY0J469T3ENXF', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-11-25 16:35:00', '2026-11-25 11:00:00'),
('01M8XXHRF8N38E3S8WK08D4CSR', '01m8xxhptg55z30ptfj85adq83', 'payment', '2026-11-27 17:12:00', '2026-11-27 11:37:00'),
('01M8XXHRGGJNZ24SM19WXEQ0E1', '01m8xxhpjzjar4g2chqtz2jsre', 'payment', '2026-11-29 17:49:00', '2026-11-29 12:14:00'),
('01M8XXHRHVYCW2DYA98H4S0BQS', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-12-01 08:26:00', '2026-12-01 02:51:00'),
('01M8XXHRJFKCNHMYVSGSYHYETB', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-12-02 09:03:00', '2026-12-02 03:28:00'),
('01M8XXHRKDGQG5ZPHV0NW8VSCK', '01m8xxhmyc2hvhq16krcwxt0g4', 'payment', '2026-12-03 09:40:00', '2026-12-03 04:05:00'),
('01M8XXHRKRSW2ZPH2FJE4DXFQX', '01m8xxhptg55z30ptfj85adq83', 'payment', '2026-12-03 10:17:00', '2026-12-03 04:42:00'),
('01M8XXHRMER0W1TS28Y2DMBS2R', '01m8xxhpjzjar4g2chqtz2jsre', 'payment', '2026-12-03 10:54:00', '2026-12-03 05:19:00'),
('01M8XXHRN3MCVSJHDDYHP0JYSS', '01m8xxhpjzjar4g2chqtz2jsre', 'payment', '2026-12-03 11:31:00', '2026-12-03 05:56:00');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(26) NOT NULL,
  `role` varchar(20) NOT NULL DEFAULT 'customer',
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `type` varchar(20) NOT NULL DEFAULT 'individual',
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `business_name` varchar(160) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `nationality` char(2) DEFAULT NULL,
  `street` varchar(160) DEFAULT NULL,
  `postal_code` varchar(16) DEFAULT NULL,
  `city` varchar(80) DEFAULT NULL,
  `country` char(2) DEFAULT NULL,
  `registration_number` varchar(40) DEFAULT NULL,
  `vat_number` varchar(20) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `pin_hash` varchar(255) DEFAULT NULL,
  `pin_set_at` timestamp NULL DEFAULT NULL,
  `pin_failed_attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `pin_locked_until` timestamp NULL DEFAULT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `last_login_at` timestamp NULL DEFAULT NULL,
  `last_login_ip` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `role`, `status`, `type`, `first_name`, `last_name`, `business_name`, `email`, `phone`, `date_of_birth`, `nationality`, `street`, `postal_code`, `city`, `country`, `registration_number`, `vat_number`, `password`, `pin_hash`, `pin_set_at`, `pin_failed_attempts`, `pin_locked_until`, `email_verified_at`, `last_login_at`, `last_login_ip`, `created_at`, `updated_at`) VALUES
('01m8xxhmqnfph4zryrsydh5hna', 'admin', 'active', 'individual', 'Ava', 'Novak', NULL, 'admin@banktech.test', NULL, NULL, NULL, NULL, NULL, NULL, 'DE', NULL, NULL, '$2y$12$cs.WIBjbRkh083CZnZUXhO.JTz0s/tZ9CUuM5kSv1r3mexuvBZerG', NULL, NULL, 0, NULL, '2026-10-29 03:07:00', '2026-12-03 07:26:53', '127.0.0.1', '2026-10-29 03:07:00', '2026-12-03 07:26:53'),
('01m8xxhmyc2hvhq16krcwxt0g4', 'customer', 'active', 'individual', 'Lena', 'Schmidt', NULL, 'lena@banktech.test', '+4915112345678', '1993-04-17', 'DE', 'Torstraße 112', '10119', 'Berlin', 'DE', NULL, NULL, '$2y$12$77SWtFUn5sVrVId7rTSdIOgQe1rmqqVMT6dfud3vCuq.x.9S7jyNu', '$2y$12$gN5YwL2Xmo5wN2iXOc2WFemNqIXHBx7ojJKL05k2/HSZ6.TwXLoMa', '2026-12-03 06:49:57', 0, NULL, '2026-11-03 03:44:00', '2026-12-03 07:26:54', '127.0.0.1', '2026-11-03 03:44:00', '2026-12-03 07:26:54'),
('01m8xxhp9yckeas4mzm5bafjp9', 'customer', 'active', 'individual', 'Jonas', 'Weber', NULL, 'jonas@banktech.test', '+436641234567', '1988-11-02', 'AT', 'Mariahilfer Straße 45', '1060', 'Wien', 'AT', NULL, NULL, '$2y$12$8blY.7kgxQhwXljHVsjOGu9YBKUlsiXzRUPVlMZd6MvGjwc0IK3Tm', '$2y$12$jJRS2a4wyJS0Mmo3ueD/d.HBZudJIYi64O6gXLpOXCIWmqPgrUsWe', '2026-12-03 06:49:57', 0, NULL, '2026-11-04 04:21:00', NULL, NULL, '2026-11-04 04:21:00', '2026-12-03 06:49:57'),
('01m8xxhpjzjar4g2chqtz2jsre', 'customer', 'active', 'business', 'Mia', 'Fischer', 'Nordlicht Studio GmbH', 'mia@nordlicht.test', '+4940123456789', '1985-06-23', 'DE', 'Große Elbstraße 68', '22767', 'Hamburg', 'DE', 'HRB 182736', 'DE298374615', '$2y$12$rVriXGU.8GLQ7v6wKCEYp.hBam/9K97I5s8TkOcSI4f3JlOZxE8vm', '$2y$12$CLDtvjZ8sw8LAcJhX2f9Teg4.yVIbu4YukpUd6guYxoTLVR105H0q', '2026-12-03 06:49:58', 0, NULL, '2026-11-06 04:58:00', NULL, NULL, '2026-11-06 04:58:00', '2026-12-03 06:49:58'),
('01m8xxhptg55z30ptfj85adq83', 'customer', 'active', 'individual', 'Lucas', 'Moreau', NULL, 'lucas@banktech.test', '+33612345678', '1996-02-09', 'FR', '18 Rue Oberkampf', '75011', 'Paris', 'FR', NULL, NULL, '$2y$12$DnZdp/Kn3DwFM.xTp2.KFerakQms4R75jp0JeHX4wvuu3AgGrxGP6', '$2y$12$caKb4A2viq.ro4EUsx3t7uH0OdvEhNlMumxRZbB6qGACg1aLYTscK', '2026-12-03 06:49:58', 0, NULL, '2026-11-13 05:35:00', NULL, NULL, '2026-11-13 05:35:00', '2026-12-03 06:49:58');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `accounts`
--
ALTER TABLE `accounts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `accounts_system_code_unique` (`system_code`),
  ADD UNIQUE KEY `accounts_iban_unique` (`iban`),
  ADD KEY `accounts_opened_by_foreign` (`opened_by`),
  ADD KEY `accounts_user_id_status_index` (`user_id`,`status`);

--
-- Indexes for table `announcements`
--
ALTER TABLE `announcements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `announcements_created_by_foreign` (`created_by`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_action_created_at_index` (`action`,`created_at`),
  ADD KEY `audit_logs_subject_type_subject_id_index` (`subject_type`,`subject_id`),
  ADD KEY `audit_logs_actor_id_created_at_index` (`actor_id`,`created_at`);

--
-- Indexes for table `auth_sessions`
--
ALTER TABLE `auth_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `auth_sessions_user_id_revoked_at_index` (`user_id`,`revoked_at`);

--
-- Indexes for table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `cards`
--
ALTER TABLE `cards`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `cards_pan_fingerprint_unique` (`pan_fingerprint`),
  ADD KEY `cards_account_id_foreign` (`account_id`),
  ADD KEY `cards_decided_by_foreign` (`decided_by`),
  ADD KEY `cards_user_id_status_index` (`user_id`,`status`),
  ADD KEY `cards_status_created_at_index` (`status`,`created_at`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `contact_messages_read_at_created_at_index` (`read_at`,`created_at`);

--
-- Indexes for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Indexes for table `fee_rules`
--
ALTER TABLE `fee_rules`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `fee_rules_transaction_type_unique` (`transaction_type`),
  ADD KEY `fee_rules_updated_by_foreign` (`updated_by`);

--
-- Indexes for table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Indexes for table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `ledger_entries`
--
ALTER TABLE `ledger_entries`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ledger_entries_transaction_id_foreign` (`transaction_id`),
  ADD KEY `ledger_entries_account_id_id_index` (`account_id`,`id`),
  ADD KEY `ledger_entries_journal_id_index` (`journal_id`);

--
-- Indexes for table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notifications_notifiable_type_notifiable_id_index` (`notifiable_type`,`notifiable_id`);

--
-- Indexes for table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Indexes for table `payees`
--
ALTER TABLE `payees`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `payees_user_id_active_iban_unique` (`user_id`,`active_iban`),
  ADD KEY `payees_internal_account_id_foreign` (`internal_account_id`),
  ADD KEY `payees_reviewed_by_foreign` (`reviewed_by`),
  ADD KEY `payees_status_created_at_index` (`status`,`created_at`);

--
-- Indexes for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `refresh_tokens_token_hash_unique` (`token_hash`),
  ADD KEY `refresh_tokens_session_id_foreign` (`session_id`);

--
-- Indexes for table `registration_requests`
--
ALTER TABLE `registration_requests`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `registration_requests_reference_unique` (`reference`),
  ADD UNIQUE KEY `registration_requests_pending_email_unique` (`pending_email`),
  ADD KEY `registration_requests_reviewed_by_foreign` (`reviewed_by`),
  ADD KEY `registration_requests_user_id_foreign` (`user_id`),
  ADD KEY `registration_requests_status_created_at_index` (`status`,`created_at`);

--
-- Indexes for table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Indexes for table `settings`
--
ALTER TABLE `settings`
  ADD PRIMARY KEY (`key`),
  ADD KEY `settings_updated_by_foreign` (`updated_by`);

--
-- Indexes for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `support_tickets_reference_unique` (`reference`),
  ADD KEY `support_tickets_transaction_id_foreign` (`transaction_id`),
  ADD KEY `support_tickets_user_id_last_reply_at_index` (`user_id`,`last_reply_at`),
  ADD KEY `support_tickets_status_last_reply_at_index` (`status`,`last_reply_at`);

--
-- Indexes for table `ticket_messages`
--
ALTER TABLE `ticket_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `ticket_messages_author_id_foreign` (`author_id`),
  ADD KEY `ticket_messages_ticket_id_id_index` (`ticket_id`,`id`);

--
-- Indexes for table `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transactions_reference_unique` (`reference`),
  ADD UNIQUE KEY `transactions_user_id_idempotency_key_unique` (`user_id`,`idempotency_key`),
  ADD KEY `transactions_payee_id_foreign` (`payee_id`),
  ADD KEY `transactions_counterparty_account_id_foreign` (`counterparty_account_id`),
  ADD KEY `transactions_linked_transaction_id_foreign` (`linked_transaction_id`),
  ADD KEY `transactions_initiated_by_foreign` (`initiated_by`),
  ADD KEY `transactions_decided_by_foreign` (`decided_by`),
  ADD KEY `transactions_account_id_created_at_index` (`account_id`,`created_at`),
  ADD KEY `transactions_status_created_at_index` (`status`,`created_at`),
  ADD KEY `transactions_user_id_created_at_index` (`user_id`,`created_at`),
  ADD KEY `transactions_type_status_index` (`type`,`status`);

--
-- Indexes for table `used_action_tokens`
--
ALTER TABLE `used_action_tokens`
  ADD PRIMARY KEY (`jti`),
  ADD KEY `used_action_tokens_user_id_foreign` (`user_id`),
  ADD KEY `used_action_tokens_expires_at_index` (`expires_at`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`),
  ADD KEY `users_role_status_created_at_index` (`role`,`status`,`created_at`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=72;

--
-- AUTO_INCREMENT for table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `fee_rules`
--
ALTER TABLE `fee_rules`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `ledger_entries`
--
ALTER TABLE `ledger_entries`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=40;

--
-- AUTO_INCREMENT for table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `ticket_messages`
--
ALTER TABLE `ticket_messages`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `accounts`
--
ALTER TABLE `accounts`
  ADD CONSTRAINT `accounts_opened_by_foreign` FOREIGN KEY (`opened_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `accounts_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `announcements`
--
ALTER TABLE `announcements`
  ADD CONSTRAINT `announcements_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_actor_id_foreign` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `auth_sessions`
--
ALTER TABLE `auth_sessions`
  ADD CONSTRAINT `auth_sessions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `cards`
--
ALTER TABLE `cards`
  ADD CONSTRAINT `cards_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `cards_decided_by_foreign` FOREIGN KEY (`decided_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `cards_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `fee_rules`
--
ALTER TABLE `fee_rules`
  ADD CONSTRAINT `fee_rules_updated_by_foreign` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `ledger_entries`
--
ALTER TABLE `ledger_entries`
  ADD CONSTRAINT `ledger_entries_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `ledger_entries_transaction_id_foreign` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`);

--
-- Constraints for table `payees`
--
ALTER TABLE `payees`
  ADD CONSTRAINT `payees_internal_account_id_foreign` FOREIGN KEY (`internal_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `payees_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `payees_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `refresh_tokens`
--
ALTER TABLE `refresh_tokens`
  ADD CONSTRAINT `refresh_tokens_session_id_foreign` FOREIGN KEY (`session_id`) REFERENCES `auth_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `registration_requests`
--
ALTER TABLE `registration_requests`
  ADD CONSTRAINT `registration_requests_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `registration_requests_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `settings`
--
ALTER TABLE `settings`
  ADD CONSTRAINT `settings_updated_by_foreign` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `support_tickets`
--
ALTER TABLE `support_tickets`
  ADD CONSTRAINT `support_tickets_transaction_id_foreign` FOREIGN KEY (`transaction_id`) REFERENCES `transactions` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `support_tickets_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `ticket_messages`
--
ALTER TABLE `ticket_messages`
  ADD CONSTRAINT `ticket_messages_author_id_foreign` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `ticket_messages_ticket_id_foreign` FOREIGN KEY (`ticket_id`) REFERENCES `support_tickets` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_account_id_foreign` FOREIGN KEY (`account_id`) REFERENCES `accounts` (`id`),
  ADD CONSTRAINT `transactions_counterparty_account_id_foreign` FOREIGN KEY (`counterparty_account_id`) REFERENCES `accounts` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transactions_decided_by_foreign` FOREIGN KEY (`decided_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transactions_initiated_by_foreign` FOREIGN KEY (`initiated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transactions_linked_transaction_id_foreign` FOREIGN KEY (`linked_transaction_id`) REFERENCES `transactions` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transactions_payee_id_foreign` FOREIGN KEY (`payee_id`) REFERENCES `payees` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `transactions_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `used_action_tokens`
--
ALTER TABLE `used_action_tokens`
  ADD CONSTRAINT `used_action_tokens_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
