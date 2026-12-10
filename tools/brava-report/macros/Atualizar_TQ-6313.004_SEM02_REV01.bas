Attribute VB_Name = "AtualizarTQ6313004_SEM02"
Option Explicit

'==========================================================================================
' TQ-6313.004 - LANCAMENTO DO AVANCO DA SEM 02 (acompanhamento semanal REV6)  -  REV01
'
' Avanco lancado pela contratada no acompanhamento semanal, aplicado no MS Project com
' todo o avanco ate a DATA LIMITE (09/12/2026):
'   - 100% com termino agendado <= limite  -> % Concluida = 100
'   - 100% com termino agendado  > limite  -> Termino real = TERMINO_REAL_PADRAO
'   - % parcial                             -> % Concluida = valor; avisa no log se a parte
'                                              concluida (campo Parar) passar do limite
' Lancamentos com inicio programado DEPOIS do limite NAO sao aplicados: ficam no log como
' "AGUARDANDO DATA REAL" (12 atividades).
' Lancamentos MENORES que o cronograma (7) NAO sao aplicados (sem reducao sem autorizacao):
' ficam no log como "REDUCAO NAO APLICADA".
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
Private gFase As Collection
Private gReduz As Collection

Private Sub Lanc(uid As Long, id As Long, pct As Long, nome As String)
    gLanc.Add Array(uid, id, pct, nome, "SEM 02")
End Sub

Private Sub Fase(uid As Long, id As Long, pct As Long, nome As String)
    gFase.Add Array(uid, id, pct, nome, "FASE INICIAL")
End Sub

Private Sub Reduz(uid As Long, id As Long, pct As Long, nome As String, pctMpp As Long)
    gReduz.Add Array(uid, id, pct, nome, pctMpp)
End Sub

Private Sub Espera(uid As Long, id As Long, pct As Long, nome As String, inicio As String)
    gEspera.Add Array(uid, id, pct, nome, inicio)
End Sub

Private Sub CarregarListas()
    Set gLanc = New Collection
    Set gEspera = New Collection
    Set gFase = New Collection
    Set gReduz = New Collection
    Lanc 2959, 5, 100, "Aquisição dos parabolts"
    Lanc 2963, 9, 100, "Compra de material - Tomada de amostra"
    Lanc 2966, 12, 100, "Aquisição de material - Selo flutuante"
    Lanc 2968, 14, 100, "Aquisição de material - Linha de emergência e dilúvio"
    Lanc 2970, 16, 100, "Aquisição do flange 6"" - Escotilha de medição"
    Lanc 2972, 18, 100, "Realizar aquisição de juntas e estojos (BV, PL e bocais)"
    Lanc 3034, 55, 100, "Montagem de andaime"
    Lanc 3035, 56, 100, "Inspeção / BRAVA"
    Lanc 3036, 57, 100, "Emissão de Recomendações / BRAVA"
    Lanc 3037, 58, 100, "Inspeção / BRAVA BSCAM"
    Lanc 3038, 59, 100, "Inspeção / BRAVA CSCAM"
    Lanc 3043, 64, 100, "Inspeção / BRAVA BSCAM"
    Lanc 3044, 65, 100, "Inspeção / BRAVA CSCAM"
    Lanc 3058, 79, 100, "Montagem de andaime"
    Lanc 3059, 80, 100, "Inspeção / BRAVA"
    Lanc 3008, 93, 100, "Inspeção / BRAVA"
    Lanc 3009, 94, 100, "Emissão de Recomendações / BRAVA"
    Lanc 3011, 96, 100, "Realizar Inspeção Visual / BRAVA (Visual, sem Andaime: Chapa"
    Lanc 3012, 97, 100, "Realizar Emissão de Recomendações / BRAVA"
    Lanc 3207, 170, 80, "Corte das chapas danificadas"
    Lanc 3157, 271, 100, "Montagem de andaime"
    Lanc 3159, 273, 47, "Aplicação tinta de fundo - N 2630"
    Lanc 3258, 315, 100, "Aplicação tinta de fundo - N 2630"
    Espera 3222, 185, 40, "Aplicação tinta de fundo - N 2630", "16/12/26"
    Espera 3177, 196, 50, "Substituição das membranas periféricas", "10/12/26"
    Espera 3187, 206, 100, "Preparar superficie em 3 chapas de sustentação do selo flutu", "10/12/26"
    Espera 3188, 207, 100, "Ensaio com LP / BRAVA", "11/12/26"
    Espera 3189, 208, 100, "Emissão de recomendações / BRAVA", "14/12/26"
    Espera 3286, 239, 75, "Tratamento de superfície nos degraus e guarda-corpo", "10/12/26"
    Espera 3287, 240, 75, "Aplicação tinta de fundo - N 2630", "10/12/26"
    Espera 3137, 251, 100, "Montagem de andaime Torre 01", "10/12/26"
    Espera 3138, 252, 100, "Montagem de andaime Torre 02", "15/12/26"
    Espera 3153, 267, 100, "Limpeza e reparo do turco danificado.", "10/12/26"
    Espera 3154, 268, 100, "Lubrificação de todas as articulações das portas", "10/12/26"
    Espera 3259, 316, 100, "Aplicação tinta de acabamento - N 2677", "05/01/27"
    Reduz 3216, 179, 0, "Preparação de superficie | Jato abrasivo", 100
    Reduz 3217, 180, 0, "Aplicação de tinta de fundo com N 2630", 100
    Reduz 3218, 181, 0, "Remoção do flange danificado", 80
    Reduz 3221, 184, 40, "Preparação de Superfície / Hidrojato", 50
    Reduz 3265, 218, 0, "Soldagem de chapas de reforço", 100
    Reduz 3158, 272, 50, "Tratamento de superfície Hidrojateamento", 80
    Reduz 3256, 313, 60, "Substituição dos grampos ""U""", 100
End Sub

Public Sub AtualizarTQ6313004_SEM02()
    Dim pj As Project, t As Task, it As Variant, lista As Collection
    Dim dLim As Date, dFim As Date
    Dim resp As VbMsgBoxResult, aplicar As Boolean, comFase As Boolean
    Dim linhas As New Collection
    Dim nOk As Long, nFase As Long, nPula As Long, nAviso As Long
    Dim acao As String, pctAntes As Long, obs As String, terTxt As String
    Dim dIni As Date, dTer As Date, k As Integer

    Set pj = ActiveProject
    If pj Is Nothing Then MsgBox "Abra o cronograma do TQ-6313.004.", vbExclamation: Exit Sub
    If InStr(1, pj.Name, "6313", vbTextCompare) = 0 Then
        If MsgBox("O projeto ativo e '" & pj.Name & "'. Esta macro e do TQ-6313.004. Continuar mesmo assim?", _
                  vbYesNo + vbExclamation) = vbNo Then Exit Sub
    End If
    dLim = CDate(DATA_LIMITE): dFim = CDate(TERMINO_REAL_PADRAO)
    CarregarListas

    comFase = False

    resp = MsgBox("TQ-6313.004 - avanco da SEM 02" & vbCrLf & _
                  "Lancamentos da contratada: " & gLanc.Count & vbCrLf & _
                  "Reducoes (nao lancadas): " & gReduz.Count & vbCrLf & _
                  "Aguardando data real (nao lancadas): " & gEspera.Count & vbCrLf & _
                  "Avanco ate: " & Format$(dLim, "dd/mm/yyyy hh:nn") & vbCrLf & vbCrLf & _
                  "SIM = SIMULAR (so gera o log)" & vbCrLf & "NAO = APLICAR" & vbCrLf & "CANCELAR = sair", _
                  vbYesNoCancel + vbQuestion, "Atualizar TQ-6313.004")
    If resp = vbCancel Then Exit Sub
    aplicar = (resp = vbNo)

    linhas.Add "Modo;" & IIf(aplicar, "APLICAR", "SIMULAR") & ";Projeto;" & pj.Name & ";Avanco ate;" & Format$(dLim, "dd/mm/yyyy hh:nn") & ""
    linhas.Add "Origem;ID exclusivo;ID;Atividade;% antes;% lancado;Inicio;Termino agendado;Acao;Termino real / concluido ate;Observacao"

    If aplicar Then Application.OpenUndoTransaction "Avanco SEM 02 TQ-6313.004"
    On Error GoTo Falha
    For k = 1 To 2
        If k = 1 Then
            If Not comFase Then GoTo ProximaLista
            Set lista = gFase
        Else
            Set lista = gLanc
        End If
        For Each it In lista
            Set t = Nothing
            On Error Resume Next
            Set t = pj.Tasks.UniqueID(CLng(it(0)))
            On Error GoTo Falha
            obs = "": acao = "": terTxt = ""
            If t Is Nothing Then
                linhas.Add it(4) & ";" & it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";;;PULADA;;ID exclusivo nao encontrado"
                nPula = nPula + 1: GoTo Proximo
            End If
            If Left$(t.Name, Len(it(3))) <> it(3) Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & t.PercentComplete & ";" & it(2) & ";;;PULADA;;Nome diferente do esperado: " & it(3)
                nPula = nPula + 1: GoTo Proximo
            End If
            If t.Summary Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";;" & it(2) & ";;;PULADA;;E resumo"
                nPula = nPula + 1: GoTo Proximo
            End If
            If t.ID <> it(1) Then obs = "ID mudou (era " & it(1) & "). "
            pctAntes = t.PercentComplete
            dIni = t.Start: dTer = t.Finish
            If CLng(it(2)) <= pctAntes Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";PULADA;;" & obs & "Cronograma ja tem avanco igual ou maior"
                nPula = nPula + 1: GoTo Proximo
            End If
            If dIni > dLim Then
                linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";PULADA;;" & obs & "Inicio depois do limite - informar data real"
                nPula = nPula + 1: GoTo Proximo
            End If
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
            If k = 1 Then nFase = nFase + 1 Else nOk = nOk + 1
            linhas.Add it(4) & ";" & it(0) & ";" & t.ID & ";" & Limpa(t.Name) & ";" & pctAntes & ";" & it(2) & ";" & Fd(dIni) & ";" & Fd(dTer) & ";" & acao & ";" & terTxt & ";" & obs
Proximo:
        Next it
ProximaLista:
    Next k
    On Error GoTo 0
    If aplicar Then Application.CloseUndoTransaction: Application.CalculateProject

    For Each it In gEspera
        linhas.Add "SEM 02;" & it(0) & ";" & it(1) & ";" & it(3) & ";;" & it(2) & ";" & it(4) & ";;AGUARDANDO DATA REAL;;Contratada lancou " & it(2) & "% mas o inicio programado e " & it(4)
    Next it

    For Each it In gReduz
        linhas.Add "SEM 02;" & it(0) & ";" & it(1) & ";" & it(3) & ";" & it(4) & ";" & it(2) & ";;;REDUCAO NAO APLICADA;;Contratada lancou " & it(2) & "% e o cronograma tem " & it(4) & "% - precisa de autorizacao"
    Next it

    Dim arq As String: arq = GravarLog(pj, linhas, aplicar)
    MsgBox IIf(aplicar, "APLICADO", "SIMULACAO") & " - TQ-6313.004" & vbCrLf & vbCrLf & _
           "Lancamentos da contratada: " & nOk & vbCrLf & _
           "Reducoes nao aplicadas: " & gReduz.Count & vbCrLf & _
           "Puladas: " & nPula & vbCrLf & _
           "Avisos (parte concluida depois do limite): " & nAviso & vbCrLf & _
           "Aguardando data real: " & gEspera.Count & vbCrLf & vbCrLf & "Log: " & arq & _
           IIf(aplicar, vbCrLf & vbCrLf & "Confira e salve como nova revisao. Ctrl+Z desfaz tudo.", ""), _
           IIf(nPula + nAviso > 0, vbExclamation, vbInformation), "Atualizar TQ-6313.004"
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
    arq = pasta & "\LOG_TQ-6313.004_SEM02_" & IIf(aplicar, "APLICADO_", "SIMULACAO_") & Format$(Now, "yyyymmdd_hhnnss") & ".csv"
    f = FreeFile
    Open arq For Output As #f
    For i = 1 To linhas.Count: Print #f, linhas(i): Next i
    Close #f
    GravarLog = arq
End Function
