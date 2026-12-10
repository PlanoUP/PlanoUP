Attribute VB_Name = "AtualizarTQ122233_SEM02"
Option Explicit

'==========================================================================================
' TQ-1222.33 - LANCAMENTO DO AVANCO DA SEM 02 (acompanhamento semanal REV6)  -  REV01
'
' Avanco lancado pela contratada no acompanhamento semanal, aplicado no MS Project com
' todo o avanco ate a DATA LIMITE (09/12/2026):
'   - 100% com termino agendado <= limite  -> % Concluida = 100
'   - 100% com termino agendado  > limite  -> Termino real = TERMINO_REAL_PADRAO
'   - % parcial                             -> % Concluida = valor; avisa no log se a parte
'                                              concluida (campo Parar) passar do limite
' Atividades com inicio programado DEPOIS do limite NAO sao lancadas: ficam no log como
' "AGUARDANDO DATA REAL" (19 atividades: 203, 462, 463, interligacoes 487-495 e 499-507).
'
' Chave = ID exclusivo. Confere o nome antes de lancar; se nao bater, pula e avisa.
' Nao reduz avanco, nao cria restricoes, nao mexe em resumos, LB nem data de status.
' SIMULAR so gera o log. APLICAR usa uma unica transacao de desfazer (Ctrl+Z desfaz tudo)
' e NAO salva o arquivo. Log CSV (;) na pasta do .mpp.
'==========================================================================================

Private Const DATA_LIMITE As String = "09/12/2026 23:59"
Private Const TERMINO_REAL_PADRAO As String = "09/12/2026 16:30"

Private gLanc As Collection
Private gEspera As Collection

Private Sub Lanc(uid As Long, id As Long, pct As Long, nome As String)
    gLanc.Add Array(uid, id, pct, nome)
End Sub

Private Sub Espera(uid As Long, id As Long, pct As Long, nome As String, inicio As String)
    gEspera.Add Array(uid, id, pct, nome, inicio)
End Sub

Private Sub CarregarListas()
    Set gLanc = New Collection
    Set gEspera = New Collection
    Lanc 4410, 55, 100, "Abrir janela na coroa central"
    Lanc 4460, 87, 100, "Realizar montagem de andaime para inspeção do costado intern"
    Lanc 4461, 91, 100, "Realizar montagem de andaime para inspeção do teto interno"
    Lanc 2545, 153, 90, "Fabricação das chapas do teto"
    Lanc 2546, 154, 60, "Instalação e soldagem - Chapas do teto"
    Lanc 2627, 213, 100, "Emitir PT/APR e sinalizar"
    Lanc 2628, 214, 100, "Recompor o talude"
    Lanc 2629, 215, 100, "Inspecionar e entregar"
    Lanc 2685, 325, 100, "Remoção dos (tampão) das duas extremidades do anel de resfri"
    Lanc 2687, 327, 100, "Fabricação do trecho do anel do resfriamento - Lado Sul"
    Lanc 2688, 328, 100, "Preparação de Superfície / Jato abrasivo - Trecho do anel do"
    Lanc 2689, 329, 100, "Aplicação tinta de fundo - N-2630 -Trecho do anel do resfria"
    Lanc 2690, 330, 100, "Remoção do trecho do anel do resfriamento - Lado Sul"
    Lanc 2691, 331, 100, "Instalação do trecho do anel do resfriamento - Lado Sul"
    Lanc 2692, 332, 100, "Desmontagem dos sprinkler's"
    Lanc 2693, 333, 100, "Montagem e soldagem dos flanges cegos nas extremidade do ane"
    Lanc 2864, 469, 100, "Aplicação de tinta de acabamento N-2677"
    Espera 2617, 203, 100, "Atendida por: recomposição da base de concreto", "10/12/26"
    Espera 2857, 462, 33, "Instalação e soldagem", "14/12/26"
    Espera 2858, 463, 33, "Inspeção", "05/01/27"
    Espera 2882, 487, 100, "Fabricação dos spools da interligação", "04/02/27"
    Espera 2883, 488, 100, "Montagem e soldagem da interligação", "16/02/27"
    Espera 2884, 489, 100, "Inspeção", "24/02/27"
    Espera 2885, 490, 100, "Relatório de Solda", "24/03/27"
    Espera 2886, 491, 100, "Teste hidrostático da linha", "01/04/27"
    Espera 2888, 493, 100, "Jato abrasivo e aplicação de tinta de fundo N-2630 nos spool", "02/04/27"
    Espera 2889, 494, 100, "Aplicação de tinta de acabamento N-2677", "06/04/27"
    Espera 2890, 495, 100, "Relatório de Pintura", "07/04/27"
    Espera 2894, 499, 100, "Fabricação dos spools da interligação", "10/02/27"
    Espera 2895, 500, 100, "Montagem e soldagem da interligação", "19/02/27"
    Espera 2896, 501, 100, "Inspeção", "19/02/27"
    Espera 2897, 502, 100, "Relatório de Solda", "09/03/27"
    Espera 2898, 503, 100, "Teste hidrostático da linha", "26/02/27"
    Espera 2900, 505, 100, "Jato abrasivo e aplicação de tinta de fundo N-2630 nos spool", "17/02/27"
    Espera 2901, 506, 100, "Aplicação de tinta de acabamento N-2677", "01/03/27"
    Espera 2902, 507, 100, "Relatório de Pintura", "02/03/27"
End Sub

Public Sub AtualizarTQ122233_SEM02()
    Dim pj As Project, t As Task, it As Variant
    Dim dLim As Date, dFim As Date
    Dim resp As VbMsgBoxResult, aplicar As Boolean
    Dim linhas As New Collection
    Dim nOk As Long, nPula As Long, nAviso As Long
    Dim acao As String, pctAntes As Long, obs As String

    Set pj = ActiveProject
    If pj Is Nothing Then MsgBox "Abra o cronograma do TQ-1222.33.", vbExclamation: Exit Sub
    If InStr(1, pj.Name, "1222", vbTextCompare) = 0 Or InStr(1, pj.Name, "33", vbTextCompare) = 0 Then
        If MsgBox("O projeto ativo e '" & pj.Name & "'. Esta macro e do TQ-1222.33. Continuar mesmo assim?", _
                  vbYesNo + vbExclamation) = vbNo Then Exit Sub
    End If
    dLim = CDate(DATA_LIMITE): dFim = CDate(TERMINO_REAL_PADRAO)
    CarregarListas

    resp = MsgBox("TQ-1222.33 - avanco da SEM 02" & vbCrLf & _
                  "Atividades a lancar: " & gLanc.Count & vbCrLf & _
                  "Aguardando data real (nao lancadas): " & gEspera.Count & vbCrLf & _
                  "Avanco ate: " & Format$(dLim, "dd/mm/yyyy hh:nn") & vbCrLf & vbCrLf & _
                  "SIM = SIMULAR (so gera o log)" & vbCrLf & "NAO = APLICAR" & vbCrLf & "CANCELAR = sair", _
                  vbYesNoCancel + vbQuestion, "Atualizar TQ-1222.33")
    If resp = vbCancel Then Exit Sub
    aplicar = (resp = vbNo)

    linhas.Add "Modo;" & IIf(aplicar, "APLICAR", "SIMULAR") & ";Projeto;" & pj.Name & ";Avanco ate;" & Format$(dLim, "dd/mm/yyyy hh:nn")
    linhas.Add "ID exclusivo;ID;Atividade;% antes;% lancado;Inicio;Termino agendado;Acao;Termino real / concluido ate;Observacao"

    If aplicar Then Application.OpenUndoTransaction "Avanco SEM 02 TQ-1222.33"
    On Error GoTo Falha
    For Each it In gLanc
        Set t = Nothing
        On Error Resume Next
        Set t = pj.Tasks.UniqueID(CLng(it(0)))
        On Error GoTo Falha
        obs = "": acao = ""
        If t Is Nothing Then
            linhas.Add it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";;;PULADA;;ID exclusivo nao encontrado"
            nPula = nPula + 1: GoTo Proximo
        End If
        If Left$(t.Name, Len(it(3))) <> it(3) Then
            linhas.Add it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & t.PercentComplete & ";" & it(2) & ";;;PULADA;;Nome diferente do esperado: " & it(3)
            nPula = nPula + 1: GoTo Proximo
        End If
        If t.Summary Then
            linhas.Add it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";;" & it(2) & ";;;PULADA;;E resumo"
            nPula = nPula + 1: GoTo Proximo
        End If
        If t.ID <> it(1) Then obs = "ID mudou (era " & it(1) & "). "
        pctAntes = t.PercentComplete
        If CLng(it(2)) <= pctAntes Then
            linhas.Add it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(t.Start) & ";" & Fd(t.Finish) & ";PULADA;;" & obs & "Cronograma ja tem avanco igual ou maior"
            nPula = nPula + 1: GoTo Proximo
        End If
        If t.Start > dLim Then
            linhas.Add it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(t.Start) & ";" & Fd(t.Finish) & ";PULADA;;" & obs & "Inicio depois do limite - informar data real"
            nPula = nPula + 1: GoTo Proximo
        End If

        Dim terTxt As String: terTxt = ""
        Dim dIni As Date, dTer As Date
        dIni = t.Start: dTer = t.Finish
        If CLng(it(2)) >= 100 Then
            If dTer <= dLim Then
                acao = "100% (termino real = termino agendado)": terTxt = Fd(dTer)
                If aplicar Then t.PercentComplete = 100
            Else
                acao = "100% com termino real " & Format$(dFim, "dd/mm hh:nn"): terTxt = Fd(dFim)
                If aplicar Then t.ActualFinish = dFim
            End If
        Else
            acao = "% parcial"
            If aplicar Then
                t.PercentComplete = CLng(it(2))
                If IsDate(t.Stop) Then
                    terTxt = Fd(t.Stop)
                    If CDate(t.Stop) > dLim Then obs = obs & "ATENCAO: parte concluida vai ate " & Fd(t.Stop) & " (depois do limite). ": nAviso = nAviso + 1
                End If
            Else
                terTxt = "calculado ao aplicar"
            End If
        End If
        nOk = nOk + 1
        linhas.Add it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";" & acao & ";" & terTxt & ";" & obs
Proximo:
    Next it
    On Error GoTo 0
    If aplicar Then Application.CloseUndoTransaction: Application.CalculateProject

    For Each it In gEspera
        linhas.Add it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";" & it(4) & ";;AGUARDANDO DATA REAL;;Contratada lancou " & it(2) & "% mas o inicio programado e " & it(4)
    Next it

    Dim arq As String: arq = GravarLog(pj, linhas, aplicar)
    MsgBox IIf(aplicar, "APLICADO", "SIMULACAO") & " - TQ-1222.33" & vbCrLf & vbCrLf & _
           "Lancadas: " & nOk & vbCrLf & "Puladas: " & nPula & vbCrLf & _
           "Avisos (parte concluida depois do limite): " & nAviso & vbCrLf & _
           "Aguardando data real: " & gEspera.Count & vbCrLf & vbCrLf & "Log: " & arq & _
           IIf(aplicar, vbCrLf & vbCrLf & "Confira e salve como nova revisao. Ctrl+Z desfaz tudo.", ""), _
           IIf(nPula + nAviso > 0, vbExclamation, vbInformation), "Atualizar TQ-1222.33"
    Exit Sub
Falha:
    Dim msg As String: msg = "Erro " & Err.Number & ": " & Err.Description
    On Error Resume Next
    If Not t Is Nothing Then msg = msg & vbCrLf & "Tarefa " & t.ID & " - " & t.Name
    If aplicar Then Application.CloseUndoTransaction
    MsgBox msg & IIf(aplicar, vbCrLf & vbCrLf & "Use Ctrl+Z para desfazer o que ja foi aplicado.", ""), vbCritical
End Sub

Private Function Fd(v As Variant) As String
    If IsDate(v) Then Fd = Format$(CDate(v), "dd/mm/yyyy hh:nn") Else Fd = "ND"
End Function

Private Function Limpa(s As String) As String
    Limpa = Replace(s, ";", ",")
End Function

Private Function GravarLog(pj As Project, linhas As Collection, aplicar As Boolean) As String
    Dim pasta As String, arq As String, f As Integer, i As Long
    pasta = pj.Path
    If Len(pasta) = 0 Then pasta = Environ$("TEMP")
    arq = pasta & "\LOG_TQ-1222.33_SEM02_" & IIf(aplicar, "APLICADO_", "SIMULACAO_") & Format$(Now, "yyyymmdd_hhnnss") & ".csv"
    f = FreeFile
    Open arq For Output As #f
    For i = 1 To linhas.Count: Print #f, linhas(i): Next i
    Close #f
    GravarLog = arq
End Function
