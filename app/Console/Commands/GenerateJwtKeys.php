<?php

namespace App\Console\Commands;

use App\Services\Auth\JwtService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class GenerateJwtKeys extends Command
{
    protected $signature = 'jwt:keys
        {--rotate : Retire the current key (kept for verification) and create a new signing key}
        {--force : Overwrite the current key pair (invalidates every issued access token)}
        {--prune : Delete retired public keys (safe once access_ttl has passed since the last rotation)}
        {--bits= : RSA modulus size (default from config/jwt.php)}';

    protected $description = 'Generate the RSA key pair used to sign (private) and verify (public) JWTs';

    public function handle(): int
    {
        $dir = JwtService::keysPath();
        $private = $dir.DIRECTORY_SEPARATOR.'private.pem';
        $public = $dir.DIRECTORY_SEPARATOR.'public.pem';
        $retiredDir = $dir.DIRECTORY_SEPARATOR.'retired';

        File::ensureDirectoryExists($retiredDir, 0700);
        // The keys must never be committed.
        File::put($dir.DIRECTORY_SEPARATOR.'.gitignore', "*\n!.gitignore\n");

        if ($this->option('prune')) {
            $count = count(File::glob($retiredDir.DIRECTORY_SEPARATOR.'*.pem'));
            File::cleanDirectory($retiredDir);
            $this->components->info("Pruned {$count} retired key(s).");

            return self::SUCCESS;
        }

        $exists = is_file($private) && is_file($public);

        if ($exists && ! $this->option('rotate') && ! $this->option('force')) {
            $this->components->info('JWT keys already exist (kid '.JwtService::thumbprint(File::get($public)).'). Use --rotate to rotate.');

            return self::SUCCESS;
        }

        if ($exists && $this->option('rotate')) {
            $oldKid = JwtService::thumbprint(File::get($public));
            File::copy($public, $retiredDir.DIRECTORY_SEPARATOR.$oldKid.'.pem');
            $this->components->info("Retired key {$oldKid}: it keeps verifying tokens it signed until they expire.");
        }

        $bits = (int) ($this->option('bits') ?: config('jwt.key_bits'));
        $options = ['private_key_bits' => $bits, 'private_key_type' => OPENSSL_KEYTYPE_RSA];

        $key = @openssl_pkey_new($options);
        if ($key === false && ($config = $this->findOpensslConfig())) {
            // Windows PHP builds often need an explicit openssl.cnf.
            $options['config'] = $config;
            $key = openssl_pkey_new($options);
        }

        if ($key === false) {
            $this->components->error('openssl_pkey_new() failed: '.openssl_error_string().'. Set OPENSSL_CONF to your openssl.cnf.');

            return self::FAILURE;
        }

        $passphrase = config('jwt.passphrase');
        openssl_pkey_export($key, $privatePem, $passphrase, array_intersect_key($options, ['config' => true]));
        $publicPem = openssl_pkey_get_details($key)['key'];

        File::put($private, $privatePem);
        File::put($public, $publicPem);
        @chmod($private, 0600);
        @chmod($public, 0644);

        $this->components->info(sprintf(
            'RSA-%d key pair written to %s (kid %s)%s.',
            $bits,
            $dir,
            JwtService::thumbprint($publicPem),
            $passphrase ? ', private key encrypted with JWT_PASSPHRASE' : '',
        ));

        return self::SUCCESS;
    }

    private function findOpensslConfig(): ?string
    {
        $phpDir = dirname(PHP_BINARY);
        $candidates = array_filter([
            getenv('OPENSSL_CONF') ?: null,
            $phpDir.'/extras/ssl/openssl.cnf',
            $phpDir.'/../apache/conf/openssl.cnf',
            'C:/Program Files/Common Files/SSL/openssl.cnf',
        ]);

        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                return realpath($candidate);
            }
        }

        return null;
    }
}
