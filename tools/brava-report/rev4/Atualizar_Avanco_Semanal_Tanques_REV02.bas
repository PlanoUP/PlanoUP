Attribute VB_Name = "modAvancoSemanalTanques"
'===============================================================================================
' BRAVA ENERGIA | REVITALIZAÇÃO DE TANQUES
' ATUALIZAÇÃO SEMANAL DE AVANÇO (% CONCLUÍDA - DURAÇÃO) A PARTIR DO EXCEL DE ACOMPANHAMENTO
' Arquivo : Atualizar_Avanco_Semanal_Tanques_REV02.bas
' Versão  : REV02 (10/12/2026) - semanas do Boletim de Curva S (semana vigente = semana que contém o corte)
'
' Macros públicas (Alt+F8):
'   AtualizarAvancoSemanalTanques  -> simula, mostra o resumo e, se você confirmar, aplica.
'   SimularAvancoSemanalTanques    -> somente simulação (não altera nada no cronograma).
'
' O que a macro altera no cronograma (somente na aplicação confirmada):
'   - Task.PercentComplete das atividades elegíveis (nunca tarefas-resumo);
'   - Data de status do projeto = data de corte do Excel às 23:59.
' O que a macro NÃO altera: linhas de base, EAP, nomes, vínculos, latências, calendários, recursos,
'   custos, restrições, campos personalizados, formatação, layout, opções de caminho crítico,
'   durações planejadas. Não cria nem exclui tarefas. Não executa "Atualizar projeto"/reprogramação.
'
' Gravação: o arquivo aberto (ex.: ...REV0.mpp) NÃO é sobrescrito. O resultado é salvo como
'   "<nome original> - CORTE dd-mm-aaaa.mpp" na mesma pasta. Antes de aplicar, uma cópia de
'   segurança do arquivo em disco é criada na subpasta _BACKUP_AVANCO_SEMANAL.
'
' Requisitos: MS Project 2010 ou superior + Excel instalado. Sem referências VBA adicionais
'   (Excel e Scripting.Dictionary por late binding).
'===============================================================================================
Option Explicit

Private Const VERSAO As String = "REV02"
Private Const ABA_MENU As String = "00 - MENU"
Private Const ABA_BASE As String = "07 - BASE DE AVANÇO"
Private Const PASTA_RELATORIOS As String = "RELATORIOS_AVANCO_SEMANAL"
Private Const PASTA_BACKUP As String = "_BACKUP_AVANCO_SEMANAL"
Private Const TOL As Double = 0.0001

' classificações
Private Const C_ATU As String = "ATUALIZADO"
Private Const C_SEM As String = "SEM ALTERAÇÃO"
Private Const C_VAZ As String = "SEM PREENCHIMENTO"
Private Const C_CON As String = "CONCLUÍDA ANTERIORMENTE"
Private Const C_RED As String = "ALERTA DE REDUÇÃO"
Private Const C_DIV As String = "DIVERGÊNCIA DE IDENTIFICAÇÃO"
Private Const C_MAR As String = "MARCO INCONSISTENTE"
Private Const C_INV As String = "PERCENTUAL INVÁLIDO"
Private Const C_NLO As String = "NÃO LOCALIZADO"
Private Const C_ERR As String = "ERRO DE ATUALIZAÇÃO"
Private Const C_DAT As String = "AGUARDANDO DATA REAL"

' ---------- estado da execução ----------
Private gPrj As Project
Private gXL As Object
Private gWB As Object
Private gModo As String
Private gTanque As String
Private gTanqueN As String
Private gAbaTanque As String
Private gCorte As Date
Private gCorteBase As Date
Private gSemana As Date
Private gStatusNovo As Date
Private gStatusAntes As Variant
Private gStatusExcel As Variant
Private gExcelPath As String
Private gExcelStamp As Date
Private gExcelGlobal As Variant
Private gPrjGlobalAntes As Variant
Private gPrjGlobalDepois As Variant
Private gFimAntes As Variant
Private gFimDepois As Variant
Private gArquivoOrigem As String
Private gArquivoSalvo As String
Private gBackup As String
Private gMaster As String
Private gNotas As String
Private gCalcOriginal As Long
Private gCalcAlterado As Boolean
Private gTelaAlterada As Boolean
Private gUndoAberto As Boolean

' ---------- linhas do Excel (somente do tanque ativo) ----------
Private gN As Long
Private aUID() As Long
Private aIDx() As Variant
Private aWBS() As String
Private aNome() As String
Private aTipo() As String
Private aCron() As String
Private aDataC() As Variant
Private aPrev() As Variant
Private aReal() As Variant
Private aAnt() As Variant
Private aObs() As String
Private aImp() As String
Private aQ() As String
Private aLinha() As Long
Private aRaw() As Variant
Private aRawObs() As String
Private aLinhaOk() As Boolean

' ---------- resultado ----------
Private aTask() As Task
Private aAntes() As Variant
Private aAlvo() As Variant
Private aClasse() As String
Private aMotivo() As String
Private aFutura() As Boolean
Private aRedAut() As Boolean
Private aAplicar() As Boolean
Private aDepois() As Variant
Private aASb() As Variant
Private aAFb() As Variant
Private aFinb() As Variant
Private aStb() As Variant
Private aASa() As Variant
Private aAFa() As Variant
Private aFina() As Variant
Private aADur() As Variant
Private aRDur() As Variant
Private aAWk() As Variant
Private aRWk() As Variant
Private aValidar() As String

'===============================================================================================
' MACROS PÚBLICAS
'===============================================================================================
Public Sub AtualizarAvancoSemanalTanques()
    Executar True
End Sub

Public Sub SimularAvancoSemanalTanques()
    Executar False
End Sub

'===============================================================================================
' FLUXO PRINCIPAL
'===============================================================================================
Private Sub Executar(ByVal permitirAplicar As Boolean)
    Dim etapa As String, msg As String, resp As VbMsgBoxResult
    Dim nElegiveis As Long, nRedAut As Long, nFut As Long, i As Long
    Dim relatorio As String

    On Error GoTo Falha
    LimparEstado
    gModo = "SIMULAÇÃO"

    etapa = "verificar o cronograma ativo"
    If Application.Projects.Count = 0 Then
        MsgBox "Abra o cronograma individual do tanque antes de executar a macro.", vbExclamation, Titulo()
        Exit Sub
    End If
    Set gPrj = ActiveProject
    gArquivoOrigem = gPrj.FullName
    gStatusAntes = gPrj.StatusDate

    etapa = "selecionar o Excel de acompanhamento"
    gExcelPath = SelecionarExcel()
    If gExcelPath = "" Then GoTo Fim

    etapa = "abrir o Excel (somente leitura) e recalcular"
    AbrirExcel
    gExcelStamp = FileDateTime(gExcelPath)

    etapa = "identificar o tanque do cronograma ativo"
    If Not IdentificarTanque() Then GoTo Fim

    etapa = "ler a data de corte na aba 00 - MENU"
    If Not LerDataCorte() Then GoTo Fim

    etapa = "ler a aba 07 - BASE DE AVANÇO"
    If Not LerBase() Then GoTo Fim

    etapa = "conferir as linhas na aba do tanque"
    If Not LerAbaTanque() Then GoTo Fim

    etapa = "indexar o cronograma por ID exclusivo"
    If Not ClassificarTudo() Then GoTo Fim

    gPrjGlobalAntes = gPrj.ProjectSummaryTask.PercentComplete
    gFimAntes = gPrj.ProjectSummaryTask.Finish
    gMaster = VerificarMaster()

    ' ---------- resumo da simulação ----------
    nElegiveis = Contar(C_ATU)
    nRedAut = 0: nFut = 0
    For i = 1 To gN
        If aRedAut(i) Then nRedAut = nRedAut + 1
        If aClasse(i) = C_ATU And aFutura(i) Then nFut = nFut + 1
    Next i

    msg = TextoResumo(nRedAut, nFut)

    If Not permitirAplicar Or nElegiveis + nRedAut = 0 Then
        etapa = "gravar o relatório da simulação"
        relatorio = GravarRelatorio()
        If nElegiveis + nRedAut = 0 And permitirAplicar Then msg = msg & vbCrLf & "Nenhum avanço elegível para aplicar."
        MsgBox msg & vbCrLf & vbCrLf & "Relatório: " & relatorio, vbInformation, Titulo()
        GoTo Fim
    End If

    resp = MsgBox(msg & vbCrLf & vbCrLf & "Aplicar agora os " & nElegiveis & " avanços elegíveis em " & gTanque & "?" & vbCrLf & _
                  "(Não = encerrar só com a simulação; o cronograma não é alterado.)", _
                  vbQuestion + vbYesNo + vbDefaultButton2, Titulo())
    If resp <> vbYes Then
        etapa = "gravar o relatório da simulação"
        relatorio = GravarRelatorio()
        MsgBox "Simulação concluída. Nada foi alterado no cronograma." & vbCrLf & vbCrLf & "Relatório: " & relatorio, vbInformation, Titulo()
        GoTo Fim
    End If

    ' ---------- autorizações do planejamento ----------
    For i = 1 To gN
        aAplicar(i) = (aClasse(i) = C_ATU)
    Next i

    If nRedAut > 0 Then
        resp = MsgBox(nRedAut & " atividade(s) têm % informado MENOR que o atual (" & C_RED & ")." & vbCrLf & _
                      "Elas estão listadas no relatório. Atividades já concluídas (100%) nunca são reduzidas." & vbCrLf & vbCrLf & _
                      "AUTORIZA reduzir o avanço dessas atividades para o valor do Excel?", _
                      vbExclamation + vbYesNo + vbDefaultButton2, Titulo())
        If resp = vbYes Then
            For i = 1 To gN
                If aRedAut(i) Then
                    aAplicar(i) = True
                    aClasse(i) = C_ATU
                    aMotivo(i) = Juntar(aMotivo(i), "redução AUTORIZADA pelo planejamento")
                End If
            Next i
        End If
    End If

    If nFut > 0 Then
        resp = MsgBox(nFut & " atividade(s) elegíveis têm início (ou término, se 100%) programado APÓS a data de corte." & vbCrLf & _
                      "Ao receber o %, o Project preenche o início/término REAL com a data programada, que fica no futuro." & vbCrLf & _
                      "A macro não inventa datas reais." & vbCrLf & vbCrLf & _
                      "Sim = aplicar mesmo assim e listar essas datas para validação." & vbCrLf & _
                      "Não = deixar pendentes (" & C_DAT & ") para você informar o início real e reexecutar.", _
                      vbQuestion + vbYesNo + vbDefaultButton2, Titulo())
        If resp <> vbYes Then
            For i = 1 To gN
                If aAplicar(i) And aFutura(i) Then
                    aAplicar(i) = False
                    aClasse(i) = C_DAT
                    aMotivo(i) = Juntar(aMotivo(i), "pendente: data programada após o corte; informar a data real no Project")
                End If
            Next i
        End If
    End If

    If ContarAplicar() = 0 Then
        relatorio = GravarRelatorio()
        MsgBox "Nenhuma atividade ficou autorizada para aplicação. Nada foi alterado." & vbCrLf & vbCrLf & "Relatório: " & relatorio, vbInformation, Titulo()
        GoTo Fim
    End If

    ' ---------- segurança antes de gravar ----------
    etapa = "verificar alterações pendentes"
    If Not gPrj.Saved Then
        resp = MsgBox("O cronograma tem alterações ainda não salvas." & vbCrLf & _
                      "Recomendado: Não, salvar (Ctrl+S) e executar de novo." & vbCrLf & vbCrLf & _
                      "Continuar mesmo assim? As alterações pendentes irão junto para o arquivo do corte; o arquivo em disco não será alterado.", _
                      vbExclamation + vbYesNo + vbDefaultButton2, Titulo())
        If resp <> vbYes Then GoTo Fim
    End If

    If gMaster <> "" Then
        resp = MsgBox("Este cronograma é referenciado por um MASTER aberto:" & vbCrLf & gMaster & vbCrLf & vbCrLf & _
                      "Recomendado: fechar o MASTER (sem salvar) antes de atualizar o tanque." & vbCrLf & _
                      "Continuar mesmo assim?", vbExclamation + vbYesNo + vbDefaultButton2, Titulo())
        If resp <> vbYes Then GoTo Fim
    End If

    etapa = "nova conferência antes da gravação"
    If FileDateTime(gExcelPath) <> gExcelStamp Then
        MsgBox "O Excel foi modificado depois da simulação. Execute a macro novamente.", vbExclamation, Titulo()
        GoTo Fim
    End If
    If ActiveProject.FullName <> gArquivoOrigem Then
        MsgBox "O cronograma ativo mudou durante a execução. Nada foi aplicado.", vbExclamation, Titulo()
        GoTo Fim
    End If

    etapa = "criar a cópia de segurança"
    gBackup = CriarBackup()

    ' ---------- aplicação ----------
    gModo = "APLICAÇÃO"
    etapa = "aplicar os avanços"
    AplicarAvancos

    etapa = "recalcular o cronograma"
    RestaurarAplicacao
    Application.CalculateProject

    etapa = "conferir o resultado"
    ConferirDepois
    gPrjGlobalDepois = gPrj.ProjectSummaryTask.PercentComplete
    gFimDepois = gPrj.ProjectSummaryTask.Finish

    If Contar(C_ERR) > 0 Then
        relatorio = GravarRelatorio()
        resp = MsgBox(Contar(C_ERR) & " atividade(s) com " & C_ERR & ". O cronograma NÃO foi salvo." & vbCrLf & vbCrLf & _
                      "Desfazer agora todas as alterações desta execução?" & vbCrLf & _
                      "(Se não desfizer, feche o arquivo sem salvar.)" & vbCrLf & vbCrLf & "Relatório: " & relatorio, _
                      vbCritical + vbYesNo + vbDefaultButton1, Titulo())
        If resp = vbYes Then
            On Error Resume Next
            Application.EditUndo
            On Error GoTo Falha
        End If
        GoTo Fim
    End If

    etapa = "salvar o arquivo do corte"
    gArquivoSalvo = SalvarComoCorte()

    etapa = "gravar o relatório final"
    relatorio = GravarRelatorio()

    MsgBox "Atualização concluída - " & gTanque & vbCrLf & vbCrLf & _
           "Avanços aplicados: " & ContarAplicados() & vbCrLf & _
           "% concluída do tanque: " & Fmt0(gPrjGlobalAntes) & "% -> " & Fmt0(gPrjGlobalDepois) & "%" & vbCrLf & _
           "Término do tanque: " & FmtD(gFimAntes) & " -> " & FmtD(gFimDepois) & vbCrLf & _
           "Data de status: " & FmtD(gStatusNovo) & vbCrLf & vbCrLf & _
           "Arquivo salvo: " & IIf(gArquivoSalvo = "", "NÃO SALVO - use Arquivo > Salvar como", gArquivoSalvo) & vbCrLf & _
           "Original preservado: " & gArquivoOrigem & vbCrLf & _
           "Cópia de segurança: " & IIf(gBackup = "", "não criada (ver relatório)", gBackup) & vbCrLf & vbCrLf & _
           "Relatório: " & relatorio & vbCrLf & vbCrLf & _
           "Reprogramação do restante (Atualizar projeto) NÃO foi executada: é etapa separada do planejamento.", _
           vbInformation, Titulo()
    GoTo Fim

Falha:
    Dim nErr As Long, dErr As String
    nErr = Err.Number: dErr = Err.Description
    On Error Resume Next
    RestaurarAplicacao
    MsgBox "Erro ao " & etapa & ":" & vbCrLf & nErr & " - " & dErr & vbCrLf & vbCrLf & _
           IIf(gModo = "APLICAÇÃO", "O cronograma NÃO foi salvo. Use Ctrl+Z ou feche o arquivo sem salvar.", "Nada foi alterado no cronograma."), _
           vbCritical, Titulo()
Fim:
    On Error Resume Next
    RestaurarAplicacao
    FecharExcel
End Sub

'===============================================================================================
' EXCEL
'===============================================================================================
Private Function SelecionarExcel() As String
    Dim pasta As String, f As String, melhor As String, dt As Date, dMelhor As Date
    Dim resp As VbMsgBoxResult, v As Variant

    pasta = gPrj.Path
    If Left$(LCase$(pasta), 4) <> "http" And pasta <> "" Then
        f = Dir(pasta & "\*ACOMPANHAMENTO*SEMANAL*.xls*")
        Do While f <> ""
            dt = FileDateTime(pasta & "\" & f)
            If melhor = "" Or dt > dMelhor Then melhor = pasta & "\" & f: dMelhor = dt
            f = Dir()
        Loop
    End If
    If melhor <> "" Then
        resp = MsgBox("Usar este Excel de acompanhamento?" & vbCrLf & vbCrLf & melhor & vbCrLf & "(modificado em " & FmtD(dMelhor) & ")" & vbCrLf & vbCrLf & _
                      "Sim = usar   |   Não = escolher outro   |   Cancelar = sair", vbQuestion + vbYesNoCancel, Titulo())
        If resp = vbCancel Then Exit Function
        If resp = vbYes Then SelecionarExcel = melhor: Exit Function
    End If

    CriarExcel
    v = gXL.GetOpenFilename("Excel (*.xlsx;*.xlsm;*.xls),*.xlsx;*.xlsm;*.xls", , "Selecione o Excel de acompanhamento semanal recebido da contratada")
    If VarType(v) = vbBoolean Then Exit Function
    SelecionarExcel = CStr(v)
End Function

Private Sub CriarExcel()
    If gXL Is Nothing Then
        Set gXL = CreateObject("Excel.Application")
        gXL.Visible = False
        gXL.DisplayAlerts = False
        gXL.ScreenUpdating = False
        On Error Resume Next
        gXL.AskToUpdateLinks = False
        gXL.EnableEvents = False
        On Error GoTo 0
    End If
End Sub

Private Sub AbrirExcel()
    StatusBarTexto "Abrindo o Excel de acompanhamento (somente leitura)..."
    CriarExcel
    Set gWB = gXL.Workbooks.Open(Filename:=gExcelPath, UpdateLinks:=0, ReadOnly:=True, AddToMru:=False)
    StatusBarTexto "Recalculando as fórmulas do Excel..."
    gXL.CalculateFull
End Sub

Private Sub FecharExcel()
    On Error Resume Next
    If Not gWB Is Nothing Then gWB.Close SaveChanges:=False
    Set gWB = Nothing
    If Not gXL Is Nothing Then gXL.Quit
    Set gXL = Nothing
    StatusBarTexto ""
End Sub

Private Function Planilha(ByVal nome As String) As Object
    Dim ws As Object
    For Each ws In gWB.Worksheets
        If NormH(ws.Name) = NormH(nome) Then Set Planilha = ws: Exit Function
    Next ws
End Function

Private Function LerArea(ByVal ws As Object) As Variant
    Dim ur As Object, ultL As Long, ultC As Long
    Set ur = ws.UsedRange
    ultL = ur.Row + ur.Rows.Count - 1
    ultC = ur.Column + ur.Columns.Count - 1
    LerArea = ws.Range(ws.Cells(1, 1), ws.Cells(ultL, ultC)).Value2
End Function

'===============================================================================================
' TANQUE E DATA DE CORTE
'===============================================================================================
Private Function IdentificarTanque() As Boolean
    Dim ws As Object, arr As Variant, r As Long, cT As Long, tanques As Object, k As Variant
    Dim nResumo As String, nArq As String, achadoResumo As String, achadoArq As String, nAchArq As Long

    Set ws = Planilha(ABA_BASE)
    If ws Is Nothing Then
        MsgBox "Aba '" & ABA_BASE & "' não encontrada no Excel selecionado.", vbCritical, Titulo()
        Exit Function
    End If
    arr = LerArea(ws)
    cT = ColunaPorCabecalho(arr, "TANQUE", 1)
    Set tanques = CreateObject("Scripting.Dictionary")
    For r = 2 To UBound(arr, 1)
        If Not IsEmpty(arr(r, cT)) Then
            If Not tanques.Exists(NormT(CStr(arr(r, cT)))) Then tanques.Add NormT(CStr(arr(r, cT))), CStr(arr(r, cT))
        End If
    Next r

    nResumo = NormT(gPrj.ProjectSummaryTask.Name)
    nArq = NormT(gPrj.Name)
    For Each k In tanques.Keys
        If nResumo = CStr(k) Then achadoResumo = CStr(k)
        If InStr(1, nArq, CStr(k), vbBinaryCompare) > 0 Then achadoArq = CStr(k): nAchArq = nAchArq + 1
    Next k

    If achadoResumo <> "" And achadoArq <> "" And achadoResumo <> achadoArq Then
        MsgBox "Identificação conflitante do tanque:" & vbCrLf & "Tarefa-resumo do projeto: " & gPrj.ProjectSummaryTask.Name & vbCrLf & _
               "Nome do arquivo: " & gPrj.Name & vbCrLf & vbCrLf & "Nada foi feito.", vbCritical, Titulo()
        Exit Function
    End If
    If achadoResumo <> "" Then
        gTanqueN = achadoResumo
    ElseIf nAchArq = 1 Then
        gTanqueN = achadoArq
    Else
        MsgBox "Não foi possível identificar o tanque do cronograma ativo (" & gPrj.Name & ")." & vbCrLf & _
               "Abra o cronograma INDIVIDUAL do tanque (não o MASTER) e execute novamente.", vbCritical, Titulo()
        Exit Function
    End If
    gTanque = tanques(gTanqueN)

    For Each ws In gWB.Worksheets
        If Right$(NormT(ws.Name), Len(gTanqueN)) = gTanqueN And NormH(ws.Name) <> NormH(ABA_BASE) Then gAbaTanque = ws.Name
    Next ws
    If gAbaTanque = "" Then
        MsgBox "Aba do tanque " & gTanque & " não encontrada no Excel.", vbCritical, Titulo()
        Exit Function
    End If
    IdentificarTanque = True
End Function

Private Function LerDataCorte() As Boolean
    Dim ws As Object, v6 As Variant, v7 As Variant, arr As Variant, r As Long, c As Long, cAv As Long, cSt As Long, hdr As Long

    Set ws = Planilha(ABA_MENU)
    If ws Is Nothing Then
        MsgBox "Aba '" & ABA_MENU & "' não encontrada.", vbCritical, Titulo()
        Exit Function
    End If
    v6 = ws.Range("E6").Value2
    v7 = ws.Range("E7").Value2
    If Not IsNumeric(v6) Or IsEmpty(v6) Or Not IsNumeric(v7) Or IsEmpty(v7) Then
        MsgBox "Datas de corte inválidas em '" & ABA_MENU & "' (E6 = " & DescreverValor(v6) & ", E7 = " & DescreverValor(v7) & ").", vbCritical, Titulo()
        Exit Function
    End If
    gCorte = DateSerial(1899, 12, 30) + Int(CDbl(v6))
    gCorteBase = DateSerial(1899, 12, 30) + Int(CDbl(v7))
    If gCorte <> gCorteBase Then
        MsgBox "A data de corte vigente (E6 = " & Format$(gCorte, "dd/mm/yyyy") & ") é diferente da data de corte da BASE (E7 = " & _
               Format$(gCorteBase, "dd/mm/yyyy") & ")." & vbCrLf & vbCrLf & _
               "Importação interrompida. Confirme com o planejamento qual semana deve ser importada e alinhe E7 com E6 no Excel.", vbCritical, Titulo()
        Exit Function
    End If
    gStatusNovo = gCorte + TimeSerial(23, 59, 0)
    If Weekday(gCorte, vbSunday) <> vbSunday Then gNotas = Juntar(gNotas, "Data de corte " & Format$(gCorte, "dd/mm/yyyy") & " não é domingo.")

    If IsDate(gStatusAntes) Then
        If CDate(gStatusAntes) > gStatusNovo + TOL Then
            MsgBox "A data de status do cronograma (" & FmtD(gStatusAntes) & ") é POSTERIOR ao corte do Excel (" & FmtD(gStatusNovo) & ")." & vbCrLf & _
                   "O Excel é de uma semana anterior. Importação interrompida.", vbCritical, Titulo()
            Exit Function
        End If
        If Abs(CDbl(CDate(gStatusAntes)) - CDbl(gStatusNovo)) < TOL Then
            gNotas = Juntar(gNotas, "O cronograma já estava com a data de status deste corte (possível reimportação; os % são acumulados, não somados).")
        End If
    End If

    ' consolidado do Excel e data de status usada na montagem (painel do MENU)
    arr = LerArea(ws)
    For r = 1 To UBound(arr, 1)
        For c = 1 To UBound(arr, 2)
            If NormH(TextoSeguro(arr(r, c))) = "AVANCOREALIZADO" Then hdr = r: cAv = c
            If NormH(TextoSeguro(arr(r, c))) = "DATADESTATUSMPP" Then cSt = c
        Next c
        If hdr > 0 Then Exit For
    Next r
    If hdr > 0 Then
        For r = hdr + 1 To UBound(arr, 1)
            If NormT(TextoSeguro(arr(r, 2))) = gTanqueN Then
                If IsNumeric(arr(r, cAv)) And Not IsEmpty(arr(r, cAv)) Then gExcelGlobal = CDbl(arr(r, cAv)) * 100
                If cSt > 0 Then
                    If IsNumeric(arr(r, cSt)) And Not IsEmpty(arr(r, cSt)) Then gStatusExcel = DateSerial(1899, 12, 30) + CDbl(arr(r, cSt))
                End If
                Exit For
            End If
        Next r
    End If
    LerDataCorte = True
End Function

'===============================================================================================
' LEITURA DA BASE DE AVANÇO E DA ABA DO TANQUE
'===============================================================================================
Private Function LerBase() As Boolean
    Dim ws As Object, arr As Variant, r As Long, n As Long
    Dim cT As Long, cB As Long, cD As Long, cE As Long, cF As Long, cG As Long, cH As Long, cI As Long
    Dim cK As Long, cL As Long, cM As Long, cP As Long, cQ As Long, cS As Long, cTL As Long
    Dim dCorte As Variant

    Set ws = Planilha(ABA_BASE)
    arr = LerArea(ws)
    cT = ColunaPorCabecalho(arr, "TANQUE", 1)
    cB = ColunaPorCabecalho(arr, "CRONOGRAMA", 2)
    cD = ColunaPorCabecalho(arr, "IDDATAREFA", 4)
    cE = ColunaPorCabecalho(arr, "UNIQUEID", 5)
    cF = ColunaPorCabecalho(arr, "EAP", 6)
    cG = ColunaPorCabecalho(arr, "NOMEDAATIVIDADE", 7)
    cH = ColunaPorCabecalho(arr, "TIPODETAREFA", 8)
    cI = ColunaPorCabecalho(arr, "DATADECORTE", 9)
    cK = ColunaPorCabecalho(arr, "%PREVISTO", 11)
    cL = ColunaPorCabecalho(arr, "%REALIZADO", 12)
    cM = ColunaPorCabecalho(arr, "%REALIZADOANTERIOR", 13)
    cP = ColunaPorCabecalho(arr, "OBSERVACOES", 16)
    cQ = ColunaPorCabecalho(arr, "STATUSDEATUALIZACAO", 17)
    cS = ColunaPorCabecalho(arr, "IMPORTAR(S/N)", 19)
    cTL = ColunaPorCabecalho(arr, "LINHANAABA", 20)

    For r = 2 To UBound(arr, 1)
        If NormT(TextoSeguro(arr(r, cT))) = gTanqueN Then n = n + 1
    Next r
    If n = 0 Then
        MsgBox "Nenhuma linha do tanque " & gTanque & " na aba " & ABA_BASE & ".", vbCritical, Titulo()
        Exit Function
    End If
    Dimensionar n

    n = 0
    For r = 2 To UBound(arr, 1)
        If NormT(TextoSeguro(arr(r, cT))) = gTanqueN Then
            n = n + 1
            aUID(n) = CLngSeguro(arr(r, cE))
            aIDx(n) = arr(r, cD)
            aWBS(n) = TextoWBS(arr(r, cF))
            aNome(n) = TextoSeguro(arr(r, cG))
            aTipo(n) = TextoSeguro(arr(r, cH))
            aCron(n) = TextoSeguro(arr(r, cB))
            aDataC(n) = arr(r, cI)
            aPrev(n) = arr(r, cK)
            aReal(n) = arr(r, cL)
            aAnt(n) = arr(r, cM)
            aObs(n) = TextoSeguro(arr(r, cP))
            aQ(n) = TextoSeguro(arr(r, cQ))
            aImp(n) = UCase$(Trim$(TextoSeguro(arr(r, cS))))
            aLinha(n) = CLngSeguro(arr(r, cTL))
            ' data de corte de cada linha precisa ser a mesma do MENU
            dCorte = arr(r, cI)
            If IsNumeric(dCorte) And Not IsEmpty(dCorte) Then
                If Int(CDbl(dCorte)) <> CLng(gCorteBase) Then
                    MsgBox "A linha " & r & " da BASE tem data de corte " & Format$(DateSerial(1899, 12, 30) + CDbl(dCorte), "dd/mm/yyyy") & _
                           ", diferente de " & Format$(gCorteBase, "dd/mm/yyyy") & ". Importação interrompida.", vbCritical, Titulo()
                    Exit Function
                End If
            End If
        End If
    Next r
    gN = n
    LerBase = True
End Function

Private Function LerAbaTanque() As Boolean
    Dim ws As Object, arr As Variant, r As Long, c As Long, hdr As Long, cUID As Long, cTipo As Long, cCorte As Long, i As Long, L As Long

    Set ws = gWB.Worksheets(gAbaTanque)
    arr = LerArea(ws)
    For r = 1 To IIf(UBound(arr, 1) < 30, UBound(arr, 1), 30)
        For c = 1 To UBound(arr, 2)
            If NormH(TextoSeguro(arr(r, c))) = "IDEXCLUSIVO" Then hdr = r: cUID = c
            If NormH(TextoSeguro(arr(r, c))) = "TIPODEAVANCO" Then cTipo = c
        Next c
        If hdr > 0 Then Exit For
    Next r
    If hdr = 0 Or cTipo = 0 Then
        MsgBox "Cabeçalho (ID exclusivo / Tipo de avanço) não encontrado na aba " & gAbaTanque & ".", vbCritical, Titulo()
        Exit Function
    End If
    ' semana vigente = semana (do Boletim de Curva S) que contém a data de corte: última data <= corte
    Dim dMelhor As Double
    For c = 1 To UBound(arr, 2)
        If IsNumeric(arr(hdr, c)) And Not IsEmpty(arr(hdr, c)) And VarType(arr(hdr, c)) <> vbString Then
            If Int(CDbl(arr(hdr, c))) <= CLng(gCorte) And CDbl(arr(hdr, c)) > dMelhor Then dMelhor = CDbl(arr(hdr, c)): cCorte = c
        End If
    Next c
    If cCorte > 0 Then
        If CLng(gCorte) - Int(dMelhor) > 6 Then cCorte = 0
    End If
    If cCorte = 0 Then
        MsgBox "Nenhuma semana da aba " & gAbaTanque & " contém a data de corte " & Format$(gCorte, "dd/mm/yyyy") & ".", vbCritical, Titulo()
        Exit Function
    End If
    gSemana = DateSerial(1899, 12, 30) + Int(dMelhor)

    For i = 1 To gN
        L = aLinha(i)
        aLinhaOk(i) = False
        If L > hdr And L <= UBound(arr, 1) Then
            If CLngSeguro(arr(L, cUID)) = aUID(i) And NormH(TextoSeguro(arr(L, cTipo))) = "REALIZADO" Then
                aLinhaOk(i) = True
                aRaw(i) = arr(L, cCorte)
                If cCorte + 1 <= UBound(arr, 2) Then aRawObs(i) = TextoSeguro(arr(L, cCorte + 1))
            End If
        End If
    Next i
    LerAbaTanque = True
End Function

'===============================================================================================
' CLASSIFICAÇÃO (SIMULAÇÃO)
'===============================================================================================
Private Function ClassificarTudo() As Boolean
    Dim idx As Object, t As Task, i As Long, vistos As Object

    StatusBarTexto "Indexando o cronograma por ID exclusivo..."
    Set idx = CreateObject("Scripting.Dictionary")
    For Each t In gPrj.Tasks
        If Not t Is Nothing Then
            If Not t.ExternalTask Then
                If Not idx.Exists(CStr(t.UniqueID)) Then idx.Add CStr(t.UniqueID), t
            End If
        End If
    Next t

    Set vistos = CreateObject("Scripting.Dictionary")
    For i = 1 To gN
        If vistos.Exists(CStr(aUID(i))) Then
            aClasse(i) = C_DIV
            aMotivo(i) = "ID exclusivo repetido no Excel para o mesmo tanque"
        Else
            vistos.Add CStr(aUID(i)), i
            If idx.Exists(CStr(aUID(i))) Then
                Set aTask(i) = idx(CStr(aUID(i)))
                ClassificarLinha i
            Else
                aClasse(i) = C_NLO
                aMotivo(i) = "ID exclusivo " & aUID(i) & " não existe no cronograma"
            End If
        End If
    Next i
    ClassificarTudo = True
End Function

Private Sub ClassificarLinha(ByVal i As Long)
    Dim t As Task, cur As Long, v As Double, p As Double, alvo As Long, ehMarco As Boolean, ant As Double, vb As Double

    Set t = aTask(i)
    cur = CLng(t.PercentComplete)
    aAntes(i) = cur
    aASb(i) = t.ActualStart
    aAFb(i) = t.ActualFinish
    aFinb(i) = t.Finish
    aStb(i) = t.Start

    ' ----- identificação -----
    If t.Summary Then aClasse(i) = C_DIV: aMotivo(i) = "tarefa-resumo no Project (o % do resumo é calculado pelo Project)": Exit Sub
    If Not TarefaAtiva(t) Then aClasse(i) = C_DIV: aMotivo(i) = "tarefa inativa no cronograma": Exit Sub
    If StrComp(Trim$(t.Name), Trim$(aNome(i)), vbBinaryCompare) <> 0 Then
        aClasse(i) = C_DIV: aMotivo(i) = "nome diferente. Excel: '" & aNome(i) & "' | Project: '" & t.Name & "'": Exit Sub
    End If
    If StrComp(Trim$(t.WBS), Trim$(aWBS(i)), vbBinaryCompare) <> 0 Then
        aClasse(i) = C_DIV: aMotivo(i) = "EAP diferente. Excel: " & aWBS(i) & " | Project: " & t.WBS: Exit Sub
    End If
    ehMarco = (NormH(aTipo(i)) = "MARCO")
    If ehMarco <> CBool(t.Milestone) Then
        aClasse(i) = C_DIV: aMotivo(i) = "tipo diferente. Excel: " & aTipo(i) & " | Project: " & IIf(t.Milestone, "Marco", "Tarefa"): Exit Sub
    End If
    If InStr(1, NormT(aCron(i)), gTanqueN, vbBinaryCompare) = 0 Then
        aClasse(i) = C_DIV: aMotivo(i) = "coluna Cronograma do Excel não corresponde ao tanque " & gTanque: Exit Sub
    End If
    If Not aLinhaOk(i) Then
        aClasse(i) = C_DIV: aMotivo(i) = "a 'Linha na aba' (" & aLinha(i) & ") não aponta para a linha REALIZADO deste ID exclusivo na aba " & gAbaTanque: Exit Sub
    End If
    If IsNumeric(aIDx(i)) And Not IsEmpty(aIDx(i)) Then
        If CLngSeguro(aIDx(i)) <> t.ID Then aMotivo(i) = Juntar(aMotivo(i), "ID mudou (Excel " & aIDx(i) & ", Project " & t.ID & "); identificado pelo ID exclusivo")
    End If

    ' ----- célula original vazia: não altera -----
    If CelulaVazia(aRaw(i)) Then
        If cur >= 100 Then aClasse(i) = C_CON Else aClasse(i) = C_VAZ
        If cur < 100 Then aMotivo(i) = Juntar(aMotivo(i), "célula de realizado vazia na aba do tanque (vazio não é 0%)")
        Exit Sub
    End If

    ' ----- valor válido? -----
    If VarType(aRaw(i)) = vbString Or VarType(aRaw(i)) = vbError Or Not IsNumeric(aRaw(i)) Then
        aClasse(i) = C_INV: aMotivo(i) = Juntar(aMotivo(i), "valor não numérico na aba do tanque: '" & DescreverValor(aRaw(i)) & "'"): Exit Sub
    End If
    v = CDbl(aRaw(i))
    If IsNumeric(aReal(i)) And Not IsEmpty(aReal(i)) And VarType(aReal(i)) <> vbString Then
        vb = CDbl(aReal(i))
        If Abs(vb - v) > 0.000001 Then aClasse(i) = C_INV: aMotivo(i) = Juntar(aMotivo(i), "BASE (" & Fmt2(vb * 100) & "%) diferente da aba do tanque (" & Fmt2(v * 100) & "%)"): Exit Sub
    End If
    If v < -0.000001 Or v > 1.000001 Then
        aClasse(i) = C_INV: aMotivo(i) = Juntar(aMotivo(i), "fora de 0% a 100% (valor " & Fmt2(v * 100) & "%)"): Exit Sub
    End If
    p = v * 100
    If ehMarco Then
        If Abs(p) > TOL And Abs(p - 100) > TOL Then
            aClasse(i) = C_MAR: aMotivo(i) = Juntar(aMotivo(i), "marco aceita só 0% ou 100% (informado " & Fmt2(p) & "%)"): Exit Sub
        End If
    End If
    alvo = Int(p + 0.5)
    If Abs(p - alvo) > TOL Then aMotivo(i) = Juntar(aMotivo(i), "arredondado de " & Fmt2(p) & "% para " & alvo & "%")
    aAlvo(i) = alvo

    ' ----- concluídas, reduções, sem alteração -----
    If cur >= 100 Then
        If alvo >= 100 Then
            aClasse(i) = C_CON
        Else
            aClasse(i) = C_RED: aMotivo(i) = Juntar(aMotivo(i), "concluída no Project (100%); Excel informa " & alvo & "%. Mantida concluída.")
        End If
        Exit Sub
    End If
    If alvo < cur Then
        aClasse(i) = C_RED: aMotivo(i) = Juntar(aMotivo(i), "Project " & cur & "% -> Excel " & alvo & "%")
        aRedAut(i) = True
        Exit Sub
    End If
    If IsNumeric(aAnt(i)) And Not IsEmpty(aAnt(i)) And VarType(aAnt(i)) <> vbString Then
        ant = CDbl(aAnt(i)) * 100
        If p < ant - TOL Then
            aClasse(i) = C_RED: aMotivo(i) = Juntar(aMotivo(i), "menor que o realizado anterior do Excel (" & Fmt2(ant) & "%)")
            aRedAut(i) = (alvo <> cur)
            Exit Sub
        End If
    End If
    If alvo = cur Then aClasse(i) = C_SEM: Exit Sub
    If aImp(i) <> "S" Then
        aClasse(i) = C_SEM: aMotivo(i) = Juntar(aMotivo(i), "Importar = '" & aImp(i) & "' na BASE (status: " & aQ(i) & ")"): Exit Sub
    End If

    aClasse(i) = C_ATU
    ' datas que o Project vai preencher sozinho
    If Not IsDate(t.ActualStart) Then
        If t.Start > gStatusNovo Then aFutura(i) = True: aValidar(i) = Juntar(aValidar(i), "início programado " & FmtD(t.Start) & " é posterior ao corte")
    End If
    If alvo >= 100 And Not IsDate(t.ActualFinish) Then
        If t.Finish > gStatusNovo Then aFutura(i) = True: aValidar(i) = Juntar(aValidar(i), "término programado " & FmtD(t.Finish) & " é posterior ao corte")
    End If
End Sub

'===============================================================================================
' APLICAÇÃO
'===============================================================================================
Private Sub AplicarAvancos()
    Dim i As Long, t As Task, n As Long, tot As Long

    tot = ContarAplicar()
    gCalcOriginal = Application.Calculation
    Application.Calculation = pjManual
    gCalcAlterado = True
    Application.ScreenUpdating = False
    gTelaAlterada = True

    On Error Resume Next
    Application.OpenUndoTransaction "Avanço semanal " & gTanque & " corte " & Format$(gCorte, "dd-mm-yyyy")
    gUndoAberto = (Err.Number = 0)
    Err.Clear
    On Error GoTo 0

    gPrj.StatusDate = gStatusNovo

    For i = 1 To gN
        If aAplicar(i) Then
            n = n + 1
            If n Mod 20 = 0 Then StatusBarTexto "Aplicando avanço " & n & " de " & tot & "..."
            Set t = aTask(i)
            ' nova conferência: a tarefa não pode ter mudado desde a simulação
            If CLng(t.PercentComplete) <> CLng(aAntes(i)) Or StrComp(Trim$(t.Name), Trim$(aNome(i)), vbBinaryCompare) <> 0 Then
                aAplicar(i) = False
                aClasse(i) = C_ERR
                aMotivo(i) = Juntar(aMotivo(i), "a tarefa mudou desde a simulação (" & aAntes(i) & "% -> " & CLng(t.PercentComplete) & "%); não aplicado")
            Else
                On Error Resume Next
                t.PercentComplete = CLng(aAlvo(i))
                If Err.Number <> 0 Then
                    aAplicar(i) = False
                    aClasse(i) = C_ERR
                    aMotivo(i) = Juntar(aMotivo(i), "erro do Project: " & Err.Description)
                    Err.Clear
                End If
                On Error GoTo 0
            End If
        End If
    Next i

    If gUndoAberto Then
        On Error Resume Next
        Application.CloseUndoTransaction
        gUndoAberto = False
        On Error GoTo 0
    End If
End Sub

Private Sub ConferirDepois()
    Dim i As Long, t As Task
    For i = 1 To gN
        If Not aTask(i) Is Nothing Then
            Set t = aTask(i)
            aDepois(i) = CLng(t.PercentComplete)
            aASa(i) = t.ActualStart
            aAFa(i) = t.ActualFinish
            aFina(i) = t.Finish
            aADur(i) = t.ActualDuration
            aRDur(i) = t.RemainingDuration
            aAWk(i) = t.ActualWork
            aRWk(i) = t.RemainingWork
            If aAplicar(i) Then
                If CLng(aDepois(i)) <> CLng(aAlvo(i)) Then
                    aClasse(i) = C_ERR
                    aMotivo(i) = Juntar(aMotivo(i), "após o recálculo o Project mostra " & aDepois(i) & "% (esperado " & aAlvo(i) & "%)")
                End If
                If Not IsDate(aASb(i)) And IsDate(aASa(i)) Then
                    aValidar(i) = Juntar(aValidar(i), "início real " & FmtD(aASa(i)) & " preenchido pelo Project" & IIf(CDate(aASa(i)) > gStatusNovo, " (FUTURO)", ""))
                End If
                If Not IsDate(aAFb(i)) And IsDate(aAFa(i)) Then
                    aValidar(i) = Juntar(aValidar(i), "término real " & FmtD(aAFa(i)) & " preenchido pelo Project" & IIf(CDate(aAFa(i)) > gStatusNovo, " (FUTURO)", ""))
                End If
                If IsDate(aFinb(i)) And IsDate(aFina(i)) Then
                    If Abs(CDbl(CDate(aFina(i))) - CDbl(CDate(aFinb(i)))) > 0.0007 Then aValidar(i) = Juntar(aValidar(i), "término mudou de " & FmtD(aFinb(i)) & " para " & FmtD(aFina(i)))
                End If
            End If
        End If
    Next i
End Sub

Private Function SalvarComoCorte() As String
    Dim pasta As String, base As String, p As Long, destino As String, n As Long, resp As VbMsgBoxResult

    pasta = gPrj.Path
    base = gPrj.Name
    If LCase$(Right$(base, 4)) = ".mpp" Then base = Left$(base, Len(base) - 4)
    p = InStr(1, UCase$(base), " - CORTE ", vbBinaryCompare)
    If p > 0 Then base = Left$(base, p - 1)
    destino = pasta & IIf(Left$(LCase$(pasta), 4) = "http", "/", "\") & base & " - CORTE " & Format$(gCorte, "dd-mm-yyyy") & ".mpp"

    If Left$(LCase$(pasta), 4) <> "http" Then
        If UCase$(destino) = UCase$(gPrj.FullName) Then destino = Replace(destino, ".mpp", " (2).mpp")
        If Dir(destino) <> "" Then
            resp = MsgBox("Já existe o arquivo:" & vbCrLf & destino & vbCrLf & vbCrLf & "Substituir? (Não = salvar com outro sufixo)", vbExclamation + vbYesNo + vbDefaultButton2, Titulo())
            If resp <> vbYes Then
                n = 2
                Do While Dir(Replace(destino, ".mpp", " (" & n & ").mpp")) <> ""
                    n = n + 1
                Loop
                destino = Replace(destino, ".mpp", " (" & n & ").mpp")
            Else
                On Error Resume Next
                Kill destino
                If Err.Number <> 0 Then
                    Err.Clear
                    n = 2
                    Do While Dir(Replace(destino, ".mpp", " (" & n & ").mpp")) <> ""
                        n = n + 1
                    Loop
                    destino = Replace(destino, ".mpp", " (" & n & ").mpp")
                End If
                On Error GoTo 0
            End If
        End If
    End If

    On Error Resume Next
    Application.FileSaveAs Name:=destino
    If Err.Number <> 0 Then
        gNotas = Juntar(gNotas, "Falha ao salvar como '" & destino & "': " & Err.Description & ". Salve manualmente.")
        Err.Clear
        Exit Function
    End If
    On Error GoTo 0
    SalvarComoCorte = ActiveProject.FullName
End Function

Private Function CriarBackup() As String
    Dim pasta As String, destino As String, base As String
    If Left$(LCase$(gArquivoOrigem), 4) = "http" Or Dir(gArquivoOrigem) = "" Then
        gNotas = Juntar(gNotas, "Cópia de segurança não criada (arquivo fora do disco local). O original não é sobrescrito.")
        Exit Function
    End If
    pasta = gPrj.Path & "\" & PASTA_BACKUP
    On Error Resume Next
    If Dir(pasta, vbDirectory) = "" Then MkDir pasta
    base = gPrj.Name
    If LCase$(Right$(base, 4)) = ".mpp" Then base = Left$(base, Len(base) - 4)
    destino = pasta & "\" & base & " - BACKUP ANTES CORTE " & Format$(gCorte, "dd-mm-yyyy") & " " & Format$(Now, "yyyymmdd-hhnnss") & ".mpp"
    FileCopy gArquivoOrigem, destino
    If Err.Number <> 0 Then
        gNotas = Juntar(gNotas, "Cópia de segurança não criada (" & Err.Description & "). O original não é sobrescrito: o resultado vai para um arquivo novo.")
        Err.Clear
        Exit Function
    End If
    On Error GoTo 0
    CriarBackup = destino
End Function

Private Function VerificarMaster() As String
    Dim p As Project, t As Task, nomeArq As String, s As String
    nomeArq = UCase$(gPrj.Name)
    On Error Resume Next
    For Each p In Application.Projects
        If p.FullName <> gPrj.FullName Then
            For Each t In p.Tasks
                If Not t Is Nothing Then
                    If t.Subproject <> "" Then
                        If UCase$(Mid$(t.Subproject, InStrRev(t.Subproject, "\") + 1)) = nomeArq Then s = Juntar(s, p.Name & " -> " & t.Subproject)
                    End If
                End If
            Next t
        End If
    Next p
    VerificarMaster = s
End Function

'===============================================================================================
' RELATÓRIO
'===============================================================================================
Private Function GravarRelatorio() As String
    Dim pasta As String, nomeArq As String, det As Variant, res As Variant, dat As Variant
    Dim i As Long, r As Long, nDat As Long, wb As Object, ws As Object, caminho As String

    pasta = PastaRelatorios()
    nomeArq = "RELATORIO AVANCO " & gTanque & " - CORTE " & Format$(gCorte, "dd-mm-yyyy") & " - " & _
              IIf(gModo = "APLICAÇÃO", "APLICACAO", "SIMULACAO") & " " & Format$(Now, "yyyymmdd-hhnnss")

    det = MontarDetalhe()
    res = MontarResumo()
    For i = 1 To gN
        If aValidar(i) <> "" Then nDat = nDat + 1
    Next i
    ReDim dat(1 To nDat + 1, 1 To 8)
    dat(1, 1) = "ID": dat(1, 2) = "ID exclusivo": dat(1, 3) = "EAP": dat(1, 4) = "Nome da atividade"
    dat(1, 5) = "% aplicado / previsto": dat(1, 6) = "Resultado": dat(1, 7) = "O que validar": dat(1, 8) = "Observação da contratada"
    r = 1
    For i = 1 To gN
        If aValidar(i) <> "" Then
            r = r + 1
            If aTask(i) Is Nothing Then dat(r, 1) = aIDx(i) Else dat(r, 1) = aTask(i).ID
            dat(r, 2) = aUID(i): dat(r, 3) = aWBS(i): dat(r, 4) = aNome(i)
            dat(r, 5) = aAlvo(i): dat(r, 6) = aClasse(i): dat(r, 7) = aValidar(i): dat(r, 8) = ObsContratada(i)
        End If
    Next i

    On Error GoTo SemExcel
    CriarExcel
    Set wb = gXL.Workbooks.Add
    Do While wb.Worksheets.Count < 3
        wb.Worksheets.Add After:=wb.Worksheets(wb.Worksheets.Count)
    Loop
    EscreverAba wb.Worksheets(1), "RESUMO", res, False
    EscreverAba wb.Worksheets(2), "DETALHE", det, True
    EscreverAba wb.Worksheets(3), "DATAS A VALIDAR", dat, True
    wb.Worksheets(1).Activate
    caminho = pasta & "\" & nomeArq & ".xlsx"
    wb.SaveAs Filename:=caminho, FileFormat:=51
    wb.Close SaveChanges:=False
    GravarRelatorio = caminho
    Exit Function

SemExcel:
    On Error Resume Next
    If Not wb Is Nothing Then wb.Close SaveChanges:=False
    Err.Clear
    caminho = pasta & "\" & nomeArq & ".csv"
    GravarCSV caminho, res, det
    GravarRelatorio = caminho
End Function

Private Sub EscreverAba(ByVal ws As Object, ByVal nome As String, ByVal dados As Variant, ByVal tabela As Boolean)
    Dim nl As Long, nc As Long, c As Long
    ws.Name = nome
    nl = UBound(dados, 1): nc = UBound(dados, 2)
    ws.Range(ws.Cells(1, 1), ws.Cells(nl, nc)).Value = dados
    ws.Rows(1).Font.Bold = True
    If tabela Then
        ws.Range(ws.Cells(1, 1), ws.Cells(1, nc)).Interior.Color = RGB(26, 5, 114)
        ws.Range(ws.Cells(1, 1), ws.Cells(1, nc)).Font.Color = RGB(255, 255, 255)
        ws.Range(ws.Cells(1, 1), ws.Cells(nl, nc)).AutoFilter
        On Error Resume Next
        ws.Activate
        ws.Parent.Windows(1).FreezePanes = False
        ws.Range("A2").Select
        ws.Parent.Windows(1).FreezePanes = True
        On Error GoTo 0
    End If
    ws.Columns.AutoFit
    If tabela Then
        For c = 1 To nc
            If ws.Columns(c).ColumnWidth > 60 Then ws.Columns(c).ColumnWidth = 60
        Next c
    End If
End Sub

Private Function MontarDetalhe() As Variant
    Dim d As Variant, i As Long, nc As Long, r As Long, h As Variant, c As Long
    h = Array("Tanque", "Data de corte", "Modo", "ID", "ID exclusivo", "EAP", "Nome da atividade", "Tipo", _
              "% anterior no Project", "% informado no Excel", "% aplicado", "Diferença (p.p.)", "% previsto (Excel)", _
              "Observações da contratada", "Resultado", "Motivo / observação da macro", "Linha na aba", _
              "Início programado (antes)", "Início real (antes)", "Início real (depois)", "Término real (antes)", "Término real (depois)", _
              "Término (antes)", "Término (depois)", "Duração real (h)", "Duração restante (h)", "Trabalho real (h)", "Trabalho restante (h)", "Datas a validar")
    nc = UBound(h) + 1
    ReDim d(1 To gN + 1, 1 To nc)
    For c = 1 To nc: d(1, c) = h(c - 1): Next c
    For i = 1 To gN
        r = i + 1
        d(r, 1) = gTanque
        d(r, 2) = gCorte
        d(r, 3) = gModo
        If aTask(i) Is Nothing Then d(r, 4) = aIDx(i) Else d(r, 4) = aTask(i).ID
        d(r, 5) = aUID(i)
        d(r, 6) = aWBS(i)
        d(r, 7) = aNome(i)
        d(r, 8) = aTipo(i)
        d(r, 9) = aAntes(i)
        If Not CelulaVazia(aRaw(i)) And IsNumeric(aRaw(i)) And VarType(aRaw(i)) <> vbString Then d(r, 10) = Round(CDbl(aRaw(i)) * 100, 4)
        If gModo = "APLICAÇÃO" Then
            If aAplicar(i) And aClasse(i) = C_ATU Then d(r, 11) = aDepois(i)
        Else
            If aClasse(i) = C_ATU Then d(r, 11) = aAlvo(i)
        End If
        If Not IsEmpty(d(r, 11)) And Not IsEmpty(aAntes(i)) Then
            d(r, 12) = CDbl(d(r, 11)) - CDbl(aAntes(i))
        ElseIf Not IsEmpty(d(r, 10)) And Not IsEmpty(aAntes(i)) Then
            d(r, 12) = Round(CDbl(d(r, 10)) - CDbl(aAntes(i)), 2)
        End If
        If IsNumeric(aPrev(i)) And Not IsEmpty(aPrev(i)) And VarType(aPrev(i)) <> vbString Then d(r, 13) = Round(CDbl(aPrev(i)) * 100, 2)
        d(r, 14) = ObsContratada(i)
        d(r, 15) = aClasse(i) & IIf(gModo = "SIMULAÇÃO" And aClasse(i) = C_ATU, " (simulado)", "")
        d(r, 16) = aMotivo(i)
        d(r, 17) = aLinha(i)
        d(r, 18) = DataOuVazio(aStb(i))
        d(r, 19) = DataOuVazio(aASb(i))
        d(r, 20) = DataOuVazio(aASa(i))
        d(r, 21) = DataOuVazio(aAFb(i))
        d(r, 22) = DataOuVazio(aAFa(i))
        d(r, 23) = DataOuVazio(aFinb(i))
        d(r, 24) = DataOuVazio(aFina(i))
        If Not IsEmpty(aADur(i)) Then d(r, 25) = Round(CDbl(aADur(i)) / 60, 2)
        If Not IsEmpty(aRDur(i)) Then d(r, 26) = Round(CDbl(aRDur(i)) / 60, 2)
        If Not IsEmpty(aAWk(i)) Then d(r, 27) = Round(CDbl(aAWk(i)) / 60, 2)
        If Not IsEmpty(aRWk(i)) Then d(r, 28) = Round(CDbl(aRWk(i)) / 60, 2)
        d(r, 29) = aValidar(i)
    Next i
    MontarDetalhe = d
End Function

Private Function MontarResumo() As Variant
    Dim d As Variant, r As Long, cls As Variant, k As Long, pend As Long
    ReDim d(1 To 40, 1 To 2)
    r = 0
    AddKV d, r, "BRAVA ENERGIA - Atualização semanal de avanço (" & VERSAO & ")", ""
    AddKV d, r, "Modo", gModo
    AddKV d, r, "Executado em", Now
    AddKV d, r, "Tanque", gTanque
    AddKV d, r, "Cronograma (arquivo aberto)", gArquivoOrigem
    AddKV d, r, "Arquivo salvo com o corte", IIf(gArquivoSalvo = "", "-", gArquivoSalvo)
    AddKV d, r, "Cópia de segurança", IIf(gBackup = "", "-", gBackup)
    AddKV d, r, "Excel de acompanhamento", gExcelPath
    AddKV d, r, "Aba do tanque", gAbaTanque
    AddKV d, r, "Semana do boletim usada (início)", gSemana
    AddKV d, r, "Data de corte (MENU E6 = E7)", gCorte
    AddKV d, r, "Data de status anterior do MPP", DataOuVazio(gStatusAntes)
    AddKV d, r, "Data de status aplicada", IIf(gModo = "APLICAÇÃO", gStatusNovo, "(não alterada na simulação)")
    AddKV d, r, "Data de status MPP usada na montagem do Excel", DataOuVazio(gStatusExcel)
    AddKV d, r, "Indicador", "% Concluída (duração) - Task.PercentComplete"
    AddKV d, r, "Avanço global anterior no Project (%)", gPrjGlobalAntes
    AddKV d, r, "Avanço global após atualização (%)", IIf(gModo = "APLICAÇÃO", gPrjGlobalDepois, "(simulação)")
    If IsEmpty(gExcelGlobal) Then
        AddKV d, r, "Avanço consolidado informado no Excel (%)", "-"
    Else
        AddKV d, r, "Avanço consolidado informado no Excel (%) - ponderado por Hh", Round(CDbl(gExcelGlobal), 2)
    End If
    If gModo = "APLICAÇÃO" And Not IsEmpty(gExcelGlobal) And Not IsEmpty(gPrjGlobalDepois) Then
        AddKV d, r, "Diferença Project - Excel (p.p.)", Round(CDbl(gPrjGlobalDepois) - CDbl(gExcelGlobal), 2)
    Else
        AddKV d, r, "Diferença Project - Excel (p.p.)", "(calculada na aplicação)"
    End If
    AddKV d, r, "Término do tanque antes", DataOuVazio(gFimAntes)
    AddKV d, r, "Término do tanque depois", IIf(gModo = "APLICAÇÃO", DataOuVazio(gFimDepois), "(simulação)")
    AddKV d, r, "Linhas do tanque no Excel (analisadas)", gN
    cls = Array(C_ATU, C_SEM, C_VAZ, C_CON, C_RED, C_DIV, C_MAR, C_INV, C_NLO, C_ERR, C_DAT)
    For k = 0 To UBound(cls)
        AddKV d, r, "Qtd. " & cls(k), Contar(CStr(cls(k)))
    Next k
    pend = Contar(C_RED) + Contar(C_DIV) + Contar(C_MAR) + Contar(C_INV) + Contar(C_NLO) + Contar(C_ERR) + Contar(C_DAT)
    AddKV d, r, "Quantidade de pendências", pend
    AddKV d, r, "MASTER aberto que referencia este arquivo", IIf(gMaster = "", "nenhum aberto", gMaster)
    AddKV d, r, "Notas", IIf(gNotas = "", "-", gNotas)
    MontarResumo = d
End Function

Private Sub AddKV(ByRef d As Variant, ByRef r As Long, ByVal k As String, ByVal v As Variant)
    r = r + 1
    If r > UBound(d, 1) Then Exit Sub
    d(r, 1) = k: d(r, 2) = v
End Sub

Private Sub GravarCSV(ByVal caminho As String, ByVal res As Variant, ByVal det As Variant)
    Dim st As Object, txt As String, r As Long, c As Long
    For r = 1 To UBound(res, 1)
        If Not IsEmpty(res(r, 1)) Then txt = txt & CampoCSV(res(r, 1)) & ";" & CampoCSV(res(r, 2)) & vbCrLf
    Next r
    txt = txt & vbCrLf
    For r = 1 To UBound(det, 1)
        For c = 1 To UBound(det, 2)
            txt = txt & CampoCSV(det(r, c)) & IIf(c < UBound(det, 2), ";", "")
        Next c
        txt = txt & vbCrLf
    Next r
    On Error Resume Next
    Set st = CreateObject("ADODB.Stream")
    If Not st Is Nothing Then
        st.Type = 2: st.Charset = "utf-8": st.Open
        st.WriteText txt
        st.SaveToFile caminho, 2
        st.Close
    Else
        Dim f As Integer: f = FreeFile
        Open caminho For Output As #f: Print #f, txt: Close #f
    End If
End Sub

Private Function CampoCSV(ByVal v As Variant) As String
    Dim s As String
    If IsDate(v) And VarType(v) = vbDate Then s = Format$(v, "dd/mm/yyyy hh:nn") Else s = TextoSeguro(v)
    If InStr(s, ";") > 0 Or InStr(s, """") > 0 Or InStr(s, vbLf) > 0 Then s = """" & Replace(s, """", """""") & """"
    CampoCSV = s
End Function

Private Function PastaRelatorios() As String
    Dim p As String
    p = gPrj.Path
    If p = "" Or Left$(LCase$(p), 4) = "http" Then p = Environ$("USERPROFILE") & "\Documents"
    p = p & "\" & PASTA_RELATORIOS
    On Error Resume Next
    If Dir(p, vbDirectory) = "" Then MkDir p
    PastaRelatorios = p
End Function

Private Function TextoResumo(ByVal nRedAut As Long, ByVal nFut As Long) As String
    ' mantido curto: a caixa de mensagem do Windows corta textos longos
    Dim s As String
    s = "SIMULAÇÃO - " & gTanque & "  |  corte " & Format$(gCorte, "dd/mm/yyyy") & "  |  semana " & Format$(gSemana, "dd/mm") & vbCrLf & _
        "Status do MPP: " & FmtD(gStatusAntes) & "  ->  " & FmtD(gStatusNovo) & vbCrLf & vbCrLf & _
        "Analisadas: " & gN & vbCrLf & _
        "A aplicar (avanço diferente): " & Contar(C_ATU) & IIf(nFut > 0, "  [" & nFut & " c/ data programada após o corte]", "") & vbCrLf & _
        "Sem alteração: " & Contar(C_SEM) & "   |   Sem preenchimento: " & Contar(C_VAZ) & vbCrLf & _
        "Concluídas anteriormente: " & Contar(C_CON) & vbCrLf & _
        "Reduções: " & Contar(C_RED) & IIf(nRedAut > 0, "  [" & nRedAut & " autorizáveis]", "") & vbCrLf & _
        "Divergências de identificação: " & Contar(C_DIV) & "   |   Não localizadas: " & Contar(C_NLO) & vbCrLf & _
        "Marcos inconsistentes: " & Contar(C_MAR) & "   |   % inválidos: " & Contar(C_INV) & vbCrLf & vbCrLf & _
        "% concluída do tanque (duração) - Project: " & Fmt0(gPrjGlobalAntes) & "%   |   Excel (Hh): " & IIf(IsEmpty(gExcelGlobal), "-", Fmt2(gExcelGlobal) & "%")
    If gMaster <> "" Then s = s & vbCrLf & "Atenção: há um MASTER aberto que referencia este arquivo."
    If gNotas <> "" Then s = s & vbCrLf & "Notas: " & Left$(gNotas, 180) & IIf(Len(gNotas) > 180, "...", "")
    TextoResumo = s
End Function

'===============================================================================================
' UTILITÁRIOS
'===============================================================================================
Private Sub LimparEstado()
    Set gPrj = Nothing: Set gXL = Nothing: Set gWB = Nothing
    gTanque = "": gTanqueN = "": gAbaTanque = "": gExcelPath = "": gArquivoSalvo = "": gBackup = "": gMaster = "": gNotas = ""
    gArquivoOrigem = "": gExcelGlobal = Empty: gPrjGlobalAntes = Empty: gPrjGlobalDepois = Empty: gFimAntes = Empty: gFimDepois = Empty
    gStatusAntes = Empty: gStatusExcel = Empty
    gCalcAlterado = False: gTelaAlterada = False: gUndoAberto = False
    gN = 0
End Sub

Private Sub Dimensionar(ByVal n As Long)
    ReDim aUID(1 To n): ReDim aIDx(1 To n): ReDim aWBS(1 To n): ReDim aNome(1 To n): ReDim aTipo(1 To n)
    ReDim aCron(1 To n): ReDim aDataC(1 To n): ReDim aPrev(1 To n): ReDim aReal(1 To n): ReDim aAnt(1 To n)
    ReDim aObs(1 To n): ReDim aImp(1 To n): ReDim aQ(1 To n): ReDim aLinha(1 To n): ReDim aRaw(1 To n)
    ReDim aRawObs(1 To n): ReDim aLinhaOk(1 To n)
    ReDim aTask(1 To n): ReDim aAntes(1 To n): ReDim aAlvo(1 To n): ReDim aClasse(1 To n): ReDim aMotivo(1 To n)
    ReDim aFutura(1 To n): ReDim aRedAut(1 To n): ReDim aAplicar(1 To n): ReDim aDepois(1 To n)
    ReDim aASb(1 To n): ReDim aAFb(1 To n): ReDim aFinb(1 To n): ReDim aStb(1 To n)
    ReDim aASa(1 To n): ReDim aAFa(1 To n): ReDim aFina(1 To n): ReDim aADur(1 To n): ReDim aRDur(1 To n)
    ReDim aAWk(1 To n): ReDim aRWk(1 To n): ReDim aValidar(1 To n)
End Sub

Private Sub RestaurarAplicacao()
    On Error Resume Next
    If gUndoAberto Then Application.CloseUndoTransaction: gUndoAberto = False
    If gCalcAlterado Then Application.Calculation = gCalcOriginal: gCalcAlterado = False
    If gTelaAlterada Then Application.ScreenUpdating = True: gTelaAlterada = False
    StatusBarTexto ""
End Sub

Private Sub StatusBarTexto(ByVal s As String)
    On Error Resume Next
    If s = "" Then Application.StatusBar = False Else Application.StatusBar = s
End Sub

Private Function Contar(ByVal cls As String) As Long
    Dim i As Long, n As Long
    For i = 1 To gN
        If aClasse(i) = cls Then n = n + 1
    Next i
    Contar = n
End Function

Private Function ContarAplicar() As Long
    Dim i As Long, n As Long
    For i = 1 To gN
        If aAplicar(i) Then n = n + 1
    Next i
    ContarAplicar = n
End Function

Private Function ContarAplicados() As Long
    Dim i As Long, n As Long
    For i = 1 To gN
        If aAplicar(i) And aClasse(i) = C_ATU Then n = n + 1
    Next i
    ContarAplicados = n
End Function

Private Function TarefaAtiva(ByVal t As Task) As Boolean
    On Error Resume Next
    TarefaAtiva = True
    TarefaAtiva = CBool(t.Active)
End Function

Private Function ObsContratada(ByVal i As Long) As String
    If aObs(i) <> "" Then ObsContratada = aObs(i) Else ObsContratada = aRawObs(i)
End Function

Private Function CelulaVazia(ByVal v As Variant) As Boolean
    If IsEmpty(v) Then CelulaVazia = True: Exit Function
    If VarType(v) = vbString Then CelulaVazia = (Trim$(CStr(v)) = "")
End Function

Private Function ColunaPorCabecalho(ByVal arr As Variant, ByVal chave As String, ByVal padrao As Long) As Long
    Dim c As Long
    For c = 1 To UBound(arr, 2)
        If NormH(TextoSeguro(arr(1, c))) = chave Then ColunaPorCabecalho = c: Exit Function
    Next c
    ColunaPorCabecalho = padrao
End Function

Private Function NormH(ByVal s As String) As String
    NormH = UCase$(Replace(SemAcento(s), " ", ""))
End Function

Private Function NormT(ByVal s As String) As String
    Dim i As Long, ch As String, r As String
    s = UCase$(SemAcento(s))
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        If (ch >= "A" And ch <= "Z") Or (ch >= "0" And ch <= "9") Then r = r & ch
    Next i
    NormT = r
End Function

Private Function SemAcento(ByVal s As String) As String
    Const COM As String = "ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ"
    Const SEM As String = "AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn"
    Dim i As Long, p As Long, ch As String, r As String
    For i = 1 To Len(s)
        ch = Mid$(s, i, 1)
        p = InStr(1, COM, ch, vbBinaryCompare)
        If p > 0 Then r = r & Mid$(SEM, p, 1) Else r = r & ch
    Next i
    SemAcento = r
End Function

Private Function TextoWBS(ByVal v As Variant) As String
    If VarType(v) = vbString Then
        TextoWBS = Trim$(CStr(v))
    ElseIf IsNumeric(v) And Not IsEmpty(v) Then
        TextoWBS = Replace(CStr(v), ",", ".")
    Else
        TextoWBS = Trim$(TextoSeguro(v))
    End If
End Function

Private Function TextoSeguro(ByVal v As Variant) As String
    If IsError(v) Or IsEmpty(v) Then Exit Function
    TextoSeguro = Trim$(CStr(v))
End Function

Private Function CLngSeguro(ByVal v As Variant) As Long
    On Error Resume Next
    If IsNumeric(v) And Not IsEmpty(v) Then CLngSeguro = CLng(v) Else CLngSeguro = -1
End Function

Private Function Juntar(ByVal a As String, ByVal b As String) As String
    If a = "" Then Juntar = b Else Juntar = a & " | " & b
End Function

Private Function DataOuVazio(ByVal v As Variant) As Variant
    If IsDate(v) Then DataOuVazio = CDate(v) Else DataOuVazio = Empty
End Function

Private Function FmtD(ByVal v As Variant) As String
    If IsDate(v) Then FmtD = Format$(CDate(v), "dd/mm/yyyy hh:nn") Else FmtD = "-"
End Function

Private Function Fmt0(ByVal v As Variant) As String
    If IsNumeric(v) And Not IsEmpty(v) Then Fmt0 = Format$(CDbl(v), "0") Else Fmt0 = "-"
End Function

Private Function Fmt2(ByVal v As Variant) As String
    If IsNumeric(v) And Not IsEmpty(v) Then
        If Abs(CDbl(v) - Round(CDbl(v), 0)) < 0.000001 Then Fmt2 = Format$(CDbl(v), "0") Else Fmt2 = Format$(CDbl(v), "0.00")
    Else
        Fmt2 = "-"
    End If
End Function

Private Function DescreverValor(ByVal v As Variant) As String
    If IsError(v) Then
        DescreverValor = "erro do Excel"
    ElseIf IsEmpty(v) Then
        DescreverValor = "vazio"
    Else
        DescreverValor = CStr(v)
    End If
End Function

Private Function Titulo() As String
    Titulo = "BRAVA | Avanço semanal dos tanques (" & VERSAO & ")"
End Function
