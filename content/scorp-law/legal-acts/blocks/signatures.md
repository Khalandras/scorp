<div class="signatures">
  {{#module_client_signature}}
  <div class="sig-block client-sig">
    <p>Fait à Los Santos, le {{actDate}}</p>
    {{clientSignatureHtml}}
    <p class="muted approval">Lu et approuvé, bon pour accord.</p>
    <p class="muted">{{clientSignatoryCaption}}</p>
  </div>
  {{/module_client_signature}}
  {{#module_double_signature}}
  <div class="sig-block client-sig">
    <p>Fait à Los Santos, le {{actDate}}</p>
    {{clientSignatureHtml}}
    <p class="muted approval">Lu et approuvé, bon pour accord.</p>
    <p class="muted">{{clientSignatoryCaption}}</p>
  </div>
  {{/module_double_signature}}
  <div class="sig-block master-sig">
    <p class="master-label">Pour le cabinet,</p>
    <div class="attorney-sig">{{attorneySignatureHtml}}</div>
    <p class="stamp"><img src="{{tamponUrl}}" alt="S·CORP." class="tampon" /></p>
  </div>
</div>