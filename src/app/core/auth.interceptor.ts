import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthService } from './auth.service';
import { ConfigService } from './config.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(ConfigService).value.apiBase;
  if (!req.url.startsWith(base)) return next(req);
  const auth = inject(AuthService);
  return from(auth.token()).pipe(
    switchMap((t) => next(req.clone({ setHeaders: { Authorization: `Bearer ${t}`, 'X-Correlation-Id': crypto.randomUUID() } }))),
  );
};
